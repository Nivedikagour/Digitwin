CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  full_name text,
  avatar_mode text CHECK (avatar_mode IN ('video', 'describe')),
  avatar_video_path text,
  height_cm numeric,
  weight_kg numeric,
  chest_cm numeric,
  waist_cm numeric,
  hips_cm numeric,
  shoulder_cm numeric,
  body_shape text,
  skin_tone text,
  face_shape text,
  eye_shape text,
  eye_color text,
  hair_style text,
  hair_color text,
  facial_features text,
  gender text,
  country text,
  shops text[] NOT NULL DEFAULT '{}',
  occupation text,
  age integer,
  preferences_completed boolean NOT NULL DEFAULT false,
  style_prefs text[] DEFAULT '{}',
  avoid_colors text[] DEFAULT '{}',
  onboarded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS country text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS shops text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS occupation text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS age integer;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferences_completed boolean NOT NULL DEFAULT false;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own profile select" ON public.profiles;
CREATE POLICY "own profile select" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "own profile insert" ON public.profiles;
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, preferences_completed)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data ->> 'full_name', false)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE IF NOT EXISTS public.closet_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  invited_email text NOT NULL,
  owner_label text NOT NULL DEFAULT 'A NIVIROBE member',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT closet_shares_owner_email_unique UNIQUE (owner_id, invited_email),
  CONSTRAINT closet_shares_email_not_empty CHECK (length(trim(invited_email)) > 3)
);
GRANT SELECT, INSERT, DELETE ON public.closet_shares TO authenticated;
GRANT ALL ON public.closet_shares TO service_role;
ALTER TABLE public.closet_shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner or invited friend reads share" ON public.closet_shares FOR SELECT TO authenticated USING (
  auth.uid() = owner_id OR lower(invited_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
);
CREATE POLICY "owner creates share" ON public.closet_shares FOR INSERT TO authenticated WITH CHECK (
  auth.uid() = owner_id AND lower(invited_email) <> lower(coalesce(auth.jwt() ->> 'email', ''))
);
CREATE POLICY "owner removes share" ON public.closet_shares FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE INDEX IF NOT EXISTS closet_shares_invited_email_idx ON public.closet_shares (lower(invited_email));
CREATE INDEX IF NOT EXISTS closet_shares_owner_idx ON public.closet_shares (owner_id);

CREATE TABLE IF NOT EXISTS public.wardrobe_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  brand text,
  category text NOT NULL DEFAULT 'Upper Wear',
  color text,
  swatch text,
  season text,
  fabric text,
  pattern text,
  image_path text,
  image_url text,
  source_type text NOT NULL DEFAULT 'owned' CHECK (source_type IN ('owned', 'online')),
  source_method text NOT NULL DEFAULT 'album' CHECK (source_method IN ('album', 'camera', 'web', 'online_store')),
  source_url text,
  worn integer NOT NULL DEFAULT 0,
  favorite boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.wardrobe_items ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.wardrobe_items ADD COLUMN IF NOT EXISTS source_type text NOT NULL DEFAULT 'owned';
ALTER TABLE public.wardrobe_items ADD COLUMN IF NOT EXISTS source_method text NOT NULL DEFAULT 'album';
ALTER TABLE public.wardrobe_items ADD COLUMN IF NOT EXISTS source_url text;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wardrobe_items TO authenticated;
GRANT ALL ON public.wardrobe_items TO service_role;
ALTER TABLE public.wardrobe_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own or shared wardrobe items select" ON public.wardrobe_items;
CREATE POLICY "own or shared wardrobe items select" ON public.wardrobe_items FOR SELECT TO authenticated USING (
  auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM public.closet_shares s
    WHERE s.owner_id = wardrobe_items.user_id
      AND lower(s.invited_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
);
CREATE POLICY "own wardrobe items insert" ON public.wardrobe_items FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own wardrobe items update" ON public.wardrobe_items FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own wardrobe items delete" ON public.wardrobe_items FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS wardrobe_items_user_created_idx ON public.wardrobe_items (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.outfits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  worn_on date,
  place text,
  weather text,
  mood text,
  item_ids uuid[] DEFAULT '{}',
  pieces text[] DEFAULT '{}',
  why text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.outfits TO authenticated;
GRANT ALL ON public.outfits TO service_role;
ALTER TABLE public.outfits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own outfits" ON public.outfits FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS outfits_user_created_idx ON public.outfits (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.outfit_backups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  outfit_count integer NOT NULL DEFAULT 0,
  snapshot jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.outfit_backups TO authenticated;
GRANT ALL ON public.outfit_backups TO service_role;
ALTER TABLE public.outfit_backups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own outfit backups" ON public.outfit_backups FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS outfit_backups_user_created_idx ON public.outfit_backups (user_id, created_at DESC);

DROP POLICY IF EXISTS "wardrobe read" ON storage.objects;
CREATE POLICY "wardrobe images own or shared read" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'wardrobe' AND (
    (storage.foldername(name))[1] = auth.uid()::text OR EXISTS (
      SELECT 1 FROM public.closet_shares s
      WHERE s.owner_id::text = (storage.foldername(name))[1]
        AND lower(s.invited_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  )
);
CREATE POLICY "wardrobe images own upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'wardrobe' AND (storage.foldername(name))[1] = auth.uid()::text
);
CREATE POLICY "wardrobe images own update" ON storage.objects FOR UPDATE TO authenticated USING (
  bucket_id = 'wardrobe' AND (storage.foldername(name))[1] = auth.uid()::text
) WITH CHECK (bucket_id = 'wardrobe' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "wardrobe images own delete" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'wardrobe' AND (storage.foldername(name))[1] = auth.uid()::text
);