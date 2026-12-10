# DigiTwin — Meta SAM 3D Body Microservice

Standalone Python inference wrapper for [`facebookresearch/sam-3d-body`](https://github.com/facebookresearch/sam-3d-body) using `facebook/sam-3d-body-dinov3`.

## Setup

```bash
conda create -n sam_3d_body python=3.11 -y
conda activate sam_3d_body

# Install PyTorch (CUDA 12.1 example)
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu121

# Clone Meta SAM 3D Body and install its dependencies + Detectron2
git clone https://github.com/facebookresearch/sam-3d-body.git
pip install -r services/sam3d-body/requirements.txt
pip install 'git+https://github.com/facebookresearch/detectron2.git@a1ce2f9' --no-build-isolation --no-deps

# Authenticate with Hugging Face and accept facebook/sam-3d-body-dinov3 license
huggingface-cli login
```

## Run

```bash
PYTHONPATH=./sam-3d-body uvicorn app:app --app-dir services/sam3d-body --host 0.0.0.0 --port 8001
```

Then set in the web app `.env`:

```env
AVATAR_PROVIDER="sam3d-body"
SAM3D_SERVICE_URL="http://localhost:8001"
```
