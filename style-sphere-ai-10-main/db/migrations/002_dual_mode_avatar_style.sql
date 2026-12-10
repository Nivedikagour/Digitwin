-- DigiTwin: Dual-mode avatar style (Realistic vs Korean AI Reels fallback) & sampled skin tone

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_style text DEFAULT 'realistic',
  ADD COLUMN IF NOT EXISTS avatar_skin_hex text;
