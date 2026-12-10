export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_mode: "video" | "describe" | null;
  avatar_video_path: string | null;
  avatar_glb_path: string | null;
  avatar_head_glb_path: string | null;
  avatar_face_photo_path: string | null;
  avatar_provider: string | null;
  avatar_status: "idle" | "processing" | "ready" | "mock" | "failed" | string | null;
  avatar_job_id: string | null;
  avatar_style: "realistic" | "stylized" | null;
  avatar_skin_hex: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  chest_cm: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  shoulder_cm: number | null;
  body_shape: string | null;
  skin_tone: string | null;
  face_shape: string | null;
  eye_shape: string | null;
  eye_color: string | null;
  hair_style: string | null;
  hair_color: string | null;
  facial_features: string | null;
  gender: string | null;
  country: string | null;
  shops: string[];
  occupation: string | null;
  age: number | null;
  preferences_completed: boolean;
  style_prefs: string[] | null;
  avoid_colors: string[] | null;
  onboarded: boolean;
  created_at: string;
  updated_at: string;
};

export type WardrobeItemRow = {
  id: string;
  user_id: string;
  name: string;
  brand: string | null;
  category: string;
  color: string | null;
  swatch: string | null;
  season: string | null;
  fabric: string | null;
  pattern: string | null;
  image_path: string | null;
  image_url: string | null;
  bg_removed: boolean;
  source_type: "owned" | "online";
  source_method: "album" | "camera" | "web" | "online_store";
  source_url: string | null;
  worn: number;
  favorite: boolean;
  created_at: string;
};

export type OutfitRow = {
  id: string;
  user_id: string;
  title: string;
  worn_on: string | null;
  place: string | null;
  weather: string | null;
  mood: string | null;
  item_ids: string[] | null;
  pieces: string[] | null;
  why: string | null;
  created_at: string;
};

type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow>;
      wardrobe_items: Table<WardrobeItemRow>;
      outfits: Table<OutfitRow>;
      closet_shares: Table<{
        id: string;
        owner_id: string;
        invited_email: string;
        owner_label: string;
        created_at: string;
      }>;
      outfit_backups: Table<{
        id: string;
        user_id: string;
        outfit_count: number;
        snapshot: Json;
        created_at: string;
      }>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
