-- DigiTwin: background-removed cutouts & 3D avatar pipeline fields

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_glb_path text,
  ADD COLUMN IF NOT EXISTS avatar_head_glb_path text,
  ADD COLUMN IF NOT EXISTS avatar_face_photo_path text,
  ADD COLUMN IF NOT EXISTS avatar_provider text,
  ADD COLUMN IF NOT EXISTS avatar_status text,
  ADD COLUMN IF NOT EXISTS avatar_job_id text;

ALTER TABLE public.wardrobe_items
  ADD COLUMN IF NOT EXISTS bg_removed boolean NOT NULL DEFAULT false;
