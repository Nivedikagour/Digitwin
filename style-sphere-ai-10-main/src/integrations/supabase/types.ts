export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      closet_shares: {
        Row: {
          created_at: string;
          id: string;
          invited_email: string;
          owner_id: string;
          owner_label: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          invited_email: string;
          owner_id: string;
          owner_label?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          invited_email?: string;
          owner_id?: string;
          owner_label?: string;
        };
        Relationships: [];
      };
      outfit_backups: {
        Row: {
          created_at: string;
          id: string;
          outfit_count: number;
          snapshot: Json;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          outfit_count?: number;
          snapshot?: Json;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          outfit_count?: number;
          snapshot?: Json;
          user_id?: string;
        };
        Relationships: [];
      };
      outfits: {
        Row: {
          created_at: string;
          id: string;
          item_ids: string[] | null;
          mood: string | null;
          pieces: string[] | null;
          place: string | null;
          title: string;
          user_id: string;
          weather: string | null;
          why: string | null;
          worn_on: string | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          item_ids?: string[] | null;
          mood?: string | null;
          pieces?: string[] | null;
          place?: string | null;
          title: string;
          user_id: string;
          weather?: string | null;
          why?: string | null;
          worn_on?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          item_ids?: string[] | null;
          mood?: string | null;
          pieces?: string[] | null;
          place?: string | null;
          title?: string;
          user_id?: string;
          weather?: string | null;
          why?: string | null;
          worn_on?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          age: number | null;
          avatar_face_photo_path: string | null;
          avatar_glb_path: string | null;
          avatar_head_glb_path: string | null;
          avatar_job_id: string | null;
          avatar_mode: string | null;
          avatar_provider: string | null;
          avatar_skin_hex: string | null;
          avatar_status: string | null;
          avatar_style: string | null;
          avatar_video_path: string | null;
          avoid_colors: string[] | null;
          body_shape: string | null;
          chest_cm: number | null;
          country: string | null;
          created_at: string;
          email: string | null;
          eye_color: string | null;
          eye_shape: string | null;
          face_shape: string | null;
          facial_features: string | null;
          full_name: string | null;
          gender: string | null;
          hair_color: string | null;
          hair_style: string | null;
          height_cm: number | null;
          hips_cm: number | null;
          id: string;
          occupation: string | null;
          onboarded: boolean;
          preferences_completed: boolean;
          shops: string[];
          shoulder_cm: number | null;
          skin_tone: string | null;
          style_prefs: string[] | null;
          updated_at: string;
          waist_cm: number | null;
          weight_kg: number | null;
        };
        Insert: {
          age?: number | null;
          avatar_face_photo_path?: string | null;
          avatar_glb_path?: string | null;
          avatar_head_glb_path?: string | null;
          avatar_job_id?: string | null;
          avatar_mode?: string | null;
          avatar_provider?: string | null;
          avatar_skin_hex?: string | null;
          avatar_status?: string | null;
          avatar_style?: string | null;
          avatar_video_path?: string | null;
          avoid_colors?: string[] | null;
          body_shape?: string | null;
          chest_cm?: number | null;
          country?: string | null;
          created_at?: string;
          email?: string | null;
          eye_color?: string | null;
          eye_shape?: string | null;
          face_shape?: string | null;
          facial_features?: string | null;
          full_name?: string | null;
          gender?: string | null;
          hair_color?: string | null;
          hair_style?: string | null;
          height_cm?: number | null;
          hips_cm?: number | null;
          id: string;
          occupation?: string | null;
          onboarded?: boolean;
          preferences_completed?: boolean;
          shops?: string[];
          shoulder_cm?: number | null;
          skin_tone?: string | null;
          style_prefs?: string[] | null;
          updated_at?: string;
          waist_cm?: number | null;
          weight_kg?: number | null;
        };
        Update: {
          age?: number | null;
          avatar_face_photo_path?: string | null;
          avatar_glb_path?: string | null;
          avatar_head_glb_path?: string | null;
          avatar_job_id?: string | null;
          avatar_mode?: string | null;
          avatar_provider?: string | null;
          avatar_skin_hex?: string | null;
          avatar_status?: string | null;
          avatar_style?: string | null;
          avatar_video_path?: string | null;
          avoid_colors?: string[] | null;
          body_shape?: string | null;
          chest_cm?: number | null;
          country?: string | null;
          created_at?: string;
          email?: string | null;
          eye_color?: string | null;
          eye_shape?: string | null;
          face_shape?: string | null;
          facial_features?: string | null;
          full_name?: string | null;
          gender?: string | null;
          hair_color?: string | null;
          hair_style?: string | null;
          height_cm?: number | null;
          hips_cm?: number | null;
          id?: string;
          occupation?: string | null;
          onboarded?: boolean;
          preferences_completed?: boolean;
          shops?: string[];
          shoulder_cm?: number | null;
          skin_tone?: string | null;
          style_prefs?: string[] | null;
          updated_at?: string;
          waist_cm?: number | null;
          weight_kg?: number | null;
        };
        Relationships: [];
      };
      wardrobe_items: {
        Row: {
          bg_removed: boolean;
          brand: string | null;
          category: string;
          color: string | null;
          created_at: string;
          fabric: string | null;
          favorite: boolean;
          id: string;
          image_path: string | null;
          image_url: string | null;
          name: string;
          pattern: string | null;
          season: string | null;
          source_method: string;
          source_type: string;
          source_url: string | null;
          swatch: string | null;
          user_id: string;
          worn: number;
        };
        Insert: {
          bg_removed?: boolean;
          brand?: string | null;
          category?: string;
          color?: string | null;
          created_at?: string;
          fabric?: string | null;
          favorite?: boolean;
          id?: string;
          image_path?: string | null;
          image_url?: string | null;
          name: string;
          pattern?: string | null;
          season?: string | null;
          source_method?: string;
          source_type?: string;
          source_url?: string | null;
          swatch?: string | null;
          user_id: string;
          worn?: number;
        };
        Update: {
          bg_removed?: boolean;
          brand?: string | null;
          category?: string;
          color?: string | null;
          created_at?: string;
          fabric?: string | null;
          favorite?: boolean;
          id?: string;
          image_path?: string | null;
          image_url?: string | null;
          name?: string;
          pattern?: string | null;
          season?: string | null;
          source_method?: string;
          source_type?: string;
          source_url?: string | null;
          swatch?: string | null;
          user_id?: string;
          worn?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
