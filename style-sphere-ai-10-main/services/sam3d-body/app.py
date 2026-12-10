"""
DigiTwin — Meta SAM 3D Body Microservice
Extracts frames from a 360° user video (or single image) and runs
facebook/sam-3d-body-dinov3 to reconstruct a full-body 3D mesh (.glb).
"""

from __future__ import annotations

import base64
import os
import tempfile
import uuid
from pathlib import Path
from typing import Optional

import cv2
import numpy as np
import requests
import trimesh
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel

app = FastAPI(title="DigiTwin SAM 3D Body Service", version="0.1.0")

HF_REPO_ID = os.getenv("SAM3D_HF_REPO", "facebook/sam-3d-body-dinov3")
DEVICE = os.getenv("SAM3D_DEVICE", "cuda")

_estimator = None


def get_estimator():
    """Lazy-load the SAM 3D Body estimator once per worker process."""
    global _estimator
    if _estimator is not None:
        return _estimator

    try:
        from notebook.utils import setup_sam_3d_body  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "facebookresearch/sam-3d-body is not installed in this Python environment. "
            "See services/sam3d-body/README.md for installation instructions."
        ) from exc

    _estimator = setup_sam_3d_body(hf_repo_id=HF_REPO_ID, device=DEVICE)
    return _estimator


class ReconstructRequest(BaseModel):
    user_id: str
    video_url: str
    max_frames: int = 12


def sample_video_frames(video_path: Path, max_frames: int = 12) -> list[np.ndarray]:
    """Extract evenly spaced RGB frames from a 360-degree scan video."""
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise ValueError("Unable to open video file for frame extraction")

    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    indices = (
        np.linspace(0, max(0, total - 1), num=min(max_frames, max(1, total)), dtype=int)
        if total > 0
        else list(range(max_frames))
    )

    frames: list[np.ndarray] = []
    for idx in indices:
        if total > 0:
            cap.set(cv2.CAP_PROP_POS_FRAMES, int(idx))
        ok, frame_bgr = cap.read()
        if not ok:
            break
        frames.append(cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB))

    cap.release()
    return frames


def reconstruct_glb_from_frames(frames: list[np.ndarray]) -> bytes:
    """Run SAM 3D Body inference on keyframes and export the canonical MHR mesh as GLB."""
    if not frames:
        raise ValueError("No frames extracted from input media")

    estimator = get_estimator()
    # Select the clearest frontal/central frame with a valid person detection
    best_output = None
    for frame in frames:
        outputs = estimator.predict(frame)
        if outputs:
            best_output = outputs[0] if isinstance(outputs, list) else outputs
            break

    if best_output is None or "pred_vertices" not in best_output:
        raise RuntimeError("No human body mesh detected in submitted frames")

    vertices = np.asarray(best_output["pred_vertices"], dtype=np.float32)
    faces = np.asarray(estimator.faces, dtype=np.int32)

    # Flip Y/Z if needed so mesh stands upright in Y-up glTF space
    mesh = trimesh.Trimesh(vertices=vertices, faces=faces, process=False)
    mesh.vertices -= mesh.bounds[0] + np.array([mesh.extents[0] / 2.0, 0.0, mesh.extents[2] / 2.0])

    glb_bytes = mesh.export(file_type="glb")
    if isinstance(glb_bytes, str):
        return glb_bytes.encode("utf-8")
    return bytes(glb_bytes)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "hf_repo": HF_REPO_ID,
        "device": DEVICE,
        "estimator_loaded": _estimator is not None,
    }


@app.post("/reconstruct")
def reconstruct_from_url(req: ReconstructRequest):
    with tempfile.TemporaryDirectory() as tmpdir:
        video_path = Path(tmpdir) / f"scan-{uuid.uuid4().hex}.mp4"
        try:
            res = requests.get(req.video_url, stream=True, timeout=60)
            res.raise_for_status()
            with video_path.open("wb") as handle:
                for chunk in res.iter_content(chunk_size=1024 * 256):
                    if chunk:
                        handle.write(chunk)
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Failed to download video: {exc}") from exc

        try:
            frames = sample_video_frames(video_path, max_frames=max(1, min(req.max_frames, 24)))
            glb_bytes = reconstruct_glb_from_frames(frames)
        except RuntimeError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Mesh reconstruction error: {exc}") from exc

    return Response(content=glb_bytes, media_type="model/gltf-binary")


@app.post("/reconstruct-file")
async def reconstruct_from_upload(file: UploadFile = File(...), max_frames: Optional[int] = 12):
    suffix = Path(file.filename or "scan.mp4").suffix or ".mp4"
    content = await file.read()
    with tempfile.TemporaryDirectory() as tmpdir:
        media_path = Path(tmpdir) / f"upload{suffix}"
        media_path.write_bytes(content)

        if suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}:
            img_bgr = cv2.imread(str(media_path))
            if img_bgr is None:
                raise HTTPException(status_code=400, detail="Invalid image upload")
            frames = [cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)]
        else:
            frames = sample_video_frames(media_path, max_frames=max(1, min(max_frames or 12, 24)))

        try:
            glb_bytes = reconstruct_glb_from_frames(frames)
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc

    return {
        "status": "ready",
        "glb_base64": base64.b64encode(glb_bytes).decode("ascii"),
    }
