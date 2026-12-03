export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      early_access: {
        Row: {
          call_opt_in: boolean
          consent: boolean
          created_at: string
          email: string
          fair_price_usd: number | null
          id: string
          price_arm: string | null
          price_shown_usd: number | null
          session_id: string | null
        }
        ComputedFields: never
        Insert: {
          call_opt_in?: boolean
          consent: boolean
          created_at?: string
          email: string
          fair_price_usd?: number | null
          id?: string
          price_arm?: string | null
          price_shown_usd?: number | null
          session_id?: string | null
        }
        Update: {
          call_opt_in?: boolean
          consent?: boolean
          created_at?: string
          email?: string
          fair_price_usd?: number | null
          id?: string
          price_arm?: string | null
          price_shown_usd?: number | null
          session_id?: string | null
        }
        Relationships: []
      }
      events: {
        Row: {
          channel: string | null
          created_at: string
          event_name: string
          id: string
          is_test: boolean
          price_arm: string | null
          price_shown_usd: number | null
          session_id: string | null
          value_usd: number | null
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string
          event_name: string
          id?: string
          is_test?: boolean
          price_arm?: string | null
          price_shown_usd?: number | null
          session_id?: string | null
          value_usd?: number | null
        }
        Update: {
          channel?: string | null
          created_at?: string
          event_name?: string
          id?: string
          is_test?: boolean
          price_arm?: string | null
          price_shown_usd?: number | null
          session_id?: string | null
          value_usd?: number | null
        }
        Relationships: []
      }
      excluded_sessions: {
        Row: {
          created_at: string
          note: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          note?: string | null
          session_id: string
        }
        Update: {
          created_at?: string
          note?: string | null
          session_id?: string
        }
        Relationships: []
      }
      practitioners: {
        Row: {
          created_at: string
          email: string | null
          id: string
          kind: string
          location: string | null
          name: string
          notes: string | null
          phone: string | null
          published: boolean
          telehealth: boolean
          website: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          kind?: string
          location?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          published?: boolean
          telehealth?: boolean
          website?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          kind?: string
          location?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          published?: boolean
          telehealth?: boolean
          website?: string | null
        }
        Relationships: []
      }
      reservation_followup: {
        Row: {
          call_email: string | null
          call_opt_in: boolean | null
          created_at: string
          fair_price: string | null
          id: string
          session_id: string | null
        }
        ComputedFields: never
        Insert: {
          call_email?: string | null
          call_opt_in?: boolean | null
          created_at?: string
          fair_price?: string | null
          id?: string
          session_id?: string | null
        }
        Update: {
          call_email?: string | null
          call_opt_in?: boolean | null
          created_at?: string
          fair_price?: string | null
          id?: string
          session_id?: string | null
        }
        Relationships: []
      }
      sessions: {
        Row: {
          alarm_triggered: boolean
          channel: string | null
          created_at: string
          diagnosis_status: string | null
          duration: string | null
          frequency: string | null
          id: string
          is_test: boolean
          meal_pattern: string | null
          price_arm: string | null
          price_shown_usd: number | null
          reached_step: string | null
          suspected_foods: string | null
          symptoms: string[]
          tried: string[]
        }
        ComputedFields: never
        Insert: {
          alarm_triggered?: boolean
          channel?: string | null
          created_at?: string
          diagnosis_status?: string | null
          duration?: string | null
          frequency?: string | null
          id: string
          is_test?: boolean
          meal_pattern?: string | null
          price_arm?: string | null
          price_shown_usd?: number | null
          reached_step?: string | null
          suspected_foods?: string | null
          symptoms?: string[]
          tried?: string[]
        }
        Update: {
          alarm_triggered?: boolean
          channel?: string | null
          created_at?: string
          diagnosis_status?: string | null
          duration?: string | null
          frequency?: string | null
          id?: string
          is_test?: boolean
          meal_pattern?: string | null
          price_arm?: string | null
          price_shown_usd?: number | null
          reached_step?: string | null
          suspected_foods?: string | null
          symptoms?: string[]
          tried?: string[]
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      save_session: {
        Args: {
          p_alarm_triggered: boolean
          p_diagnosis_status: string
          p_duration: string
          p_frequency: string
          p_id: string
          p_meal_pattern: string
          p_reached_step: string
          p_suspected_foods: string
          p_symptoms: string[]
          p_tried: string[]
        }
        Returns: undefined
      }
      set_reservation_feedback: {
        Args: {
          p_call_opt_in: boolean
          p_fair_price_usd: number
          p_session_id: string
        }
        Returns: undefined
      }
      set_session_meta: {
        Args: { p_channel: string; p_id: string; p_price_arm: string }
        Returns: undefined
      }
      start_session: {
        Args: {
          p_channel: string
          p_id: string
          p_is_test: boolean
          p_price_arm: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
