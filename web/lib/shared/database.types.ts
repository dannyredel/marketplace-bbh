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
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      briefs: {
        Row: {
          budget_band: string | null
          buyer_contact_id: string
          category_ids: string[]
          created_at: string
          deadline: string | null
          description: string | null
          embedding: string | null
          for_whom: string | null
          generated_image_path: string | null
          id: string
          input_mode: string
          ref: string | null
          reference_image_path: string | null
          reference_image_paths: string[]
          size_notes: string | null
          status: string
          style_words: string[]
          transcript: string | null
          uses: string[]
        }
        ComputedFields: never
        Insert: {
          budget_band?: string | null
          buyer_contact_id: string
          category_ids?: string[]
          created_at?: string
          deadline?: string | null
          description?: string | null
          embedding?: string | null
          for_whom?: string | null
          generated_image_path?: string | null
          id?: string
          input_mode?: string
          ref?: string | null
          reference_image_path?: string | null
          reference_image_paths?: string[]
          size_notes?: string | null
          status?: string
          style_words?: string[]
          transcript?: string | null
          uses?: string[]
        }
        Update: {
          budget_band?: string | null
          buyer_contact_id?: string
          category_ids?: string[]
          created_at?: string
          deadline?: string | null
          description?: string | null
          embedding?: string | null
          for_whom?: string | null
          generated_image_path?: string | null
          id?: string
          input_mode?: string
          ref?: string | null
          reference_image_path?: string | null
          reference_image_paths?: string[]
          size_notes?: string | null
          status?: string
          style_words?: string[]
          transcript?: string | null
          uses?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "briefs_buyer_contact_id_fkey"
            columns: ["buyer_contact_id"]
            isOneToOne: false
            referencedRelation: "buyer_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      buyer_contacts: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string | null
          privacy_accepted_at: string
          ref: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          name?: string | null
          privacy_accepted_at: string
          ref?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string | null
          privacy_accepted_at?: string
          ref?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          anon_id: string | null
          arm: string | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          experiment: string | null
          id: string
          name: string
          occurred_at: string
          properties: NonNullable<Json>
          ref: string | null
          side: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          anon_id?: string | null
          arm?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          experiment?: string | null
          id?: string
          name: string
          occurred_at?: string
          properties?: NonNullable<Json>
          ref?: string | null
          side?: string | null
          user_id?: string | null
        }
        Update: {
          anon_id?: string | null
          arm?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          experiment?: string | null
          id?: string
          name?: string
          occurred_at?: string
          properties?: NonNullable<Json>
          ref?: string | null
          side?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      experiment_changes: {
        Row: {
          change: NonNullable<Json>
          changed_by: string | null
          created_at: string
          id: string
          key: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          change: NonNullable<Json>
          changed_by?: string | null
          created_at?: string
          id?: string
          key: string
          reason?: string | null
        }
        Update: {
          change?: NonNullable<Json>
          changed_by?: string | null
          created_at?: string
          id?: string
          key?: string
          reason?: string | null
        }
        Relationships: []
      }
      experiment_settings: {
        Row: {
          key: string
          started_at: string | null
          status: string
          updated_at: string
          updated_by: string | null
          weights: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          started_at?: string | null
          status: string
          updated_at?: string
          updated_by?: string | null
          weights: NonNullable<Json>
        }
        Update: {
          key?: string
          started_at?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          weights?: NonNullable<Json>
        }
        Relationships: []
      }
      maker_categories: {
        Row: {
          category_id: string
          maker_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          maker_id: string
        }
        Update: {
          category_id?: string
          maker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "maker_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maker_categories_maker_id_fkey"
            columns: ["maker_id"]
            isOneToOne: false
            referencedRelation: "makers"
            referencedColumns: ["id"]
          },
        ]
      }
      maker_private: {
        Row: {
          contact_email: string | null
          created_at: string
          maker_id: string
          name: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          created_at?: string
          maker_id: string
          name?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          contact_email?: string | null
          created_at?: string
          maker_id?: string
          name?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "maker_private_maker_id_fkey"
            columns: ["maker_id"]
            isOneToOne: true
            referencedRelation: "makers"
            referencedColumns: ["id"]
          },
        ]
      }
      maker_questions: {
        Row: {
          anon_id: string | null
          answer: string | null
          answered_at: string | null
          created_at: string
          id: string
          maker_id: string
          question: string
          ref: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          anon_id?: string | null
          answer?: string | null
          answered_at?: string | null
          created_at?: string
          id?: string
          maker_id: string
          question: string
          ref?: string | null
          status?: string
        }
        Update: {
          anon_id?: string | null
          answer?: string | null
          answered_at?: string | null
          created_at?: string
          id?: string
          maker_id?: string
          question?: string
          ref?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "maker_questions_maker_id_fkey"
            columns: ["maker_id"]
            isOneToOne: false
            referencedRelation: "makers"
            referencedColumns: ["id"]
          },
        ]
      }
      makers: {
        Row: {
          alias: string
          approved_at: string | null
          bio: string | null
          commission_income_share: number | null
          commission_info: NonNullable<Json>
          created_at: string
          customisation_level: string | null
          district: string | null
          embedding: string | null
          handmade_pledge_at: string | null
          how_clients_find_you: string | null
          id: string
          image_consent_at: string | null
          instagram: string | null
          is_example: boolean
          lead_time_days: number | null
          monthly_capacity: number | null
          phone_verified_at: string | null
          price_max: number | null
          price_min: number | null
          ref: string | null
          ships: boolean
          slug: string
          status: string
          takes_commissions: boolean
          updated_at: string
          user_id: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          alias: string
          approved_at?: string | null
          bio?: string | null
          commission_income_share?: number | null
          commission_info?: NonNullable<Json>
          created_at?: string
          customisation_level?: string | null
          district?: string | null
          embedding?: string | null
          handmade_pledge_at?: string | null
          how_clients_find_you?: string | null
          id?: string
          image_consent_at?: string | null
          instagram?: string | null
          is_example?: boolean
          lead_time_days?: number | null
          monthly_capacity?: number | null
          phone_verified_at?: string | null
          price_max?: number | null
          price_min?: number | null
          ref?: string | null
          ships?: boolean
          slug: string
          status?: string
          takes_commissions?: boolean
          updated_at?: string
          user_id?: string | null
          website?: string | null
        }
        Update: {
          alias?: string
          approved_at?: string | null
          bio?: string | null
          commission_income_share?: number | null
          commission_info?: NonNullable<Json>
          created_at?: string
          customisation_level?: string | null
          district?: string | null
          embedding?: string | null
          handmade_pledge_at?: string | null
          how_clients_find_you?: string | null
          id?: string
          image_consent_at?: string | null
          instagram?: string | null
          is_example?: boolean
          lead_time_days?: number | null
          monthly_capacity?: number | null
          phone_verified_at?: string | null
          price_max?: number | null
          price_min?: number | null
          ref?: string | null
          ships?: boolean
          slug?: string
          status?: string
          takes_commissions?: boolean
          updated_at?: string
          user_id?: string | null
          website?: string | null
        }
        Relationships: []
      }
      matches: {
        Row: {
          brief_id: string | null
          confirmed_by: string | null
          created_at: string
          deal_value_eur: number | null
          follow_up_sent_at: string | null
          id: string
          level: string
          m1_at: string
          m2_at: string | null
          m3_at: string | null
          maker_id: string
          next_step: string | null
          ref: string | null
          request_id: string
        }
        ComputedFields: never
        Insert: {
          brief_id?: string | null
          confirmed_by?: string | null
          created_at?: string
          deal_value_eur?: number | null
          follow_up_sent_at?: string | null
          id?: string
          level?: string
          m1_at?: string
          m2_at?: string | null
          m3_at?: string | null
          maker_id: string
          next_step?: string | null
          ref?: string | null
          request_id: string
        }
        Update: {
          brief_id?: string | null
          confirmed_by?: string | null
          created_at?: string
          deal_value_eur?: number | null
          follow_up_sent_at?: string | null
          id?: string
          level?: string
          m1_at?: string
          m2_at?: string | null
          m3_at?: string | null
          maker_id?: string
          next_step?: string | null
          ref?: string | null
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_maker_id_fkey"
            columns: ["maker_id"]
            isOneToOne: false
            referencedRelation: "makers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          request_id: string
          sender_side: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          request_id: string
          sender_side: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          request_id?: string
          sender_side?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
        ]
      }
      piece_categories: {
        Row: {
          category_id: string
          piece_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          piece_id: string
        }
        Update: {
          category_id?: string
          piece_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "piece_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "piece_categories_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "pieces"
            referencedColumns: ["id"]
          },
        ]
      }
      pieces: {
        Row: {
          available: boolean
          created_at: string
          customisation: string | null
          depth_cm: number | null
          description: string | null
          embedding: string | null
          height_cm: number | null
          id: string
          image_path: string | null
          is_example: boolean
          maker_id: string
          materials: string[]
          price: number | null
          sort_order: number
          source_url: string | null
          style_words: string[]
          technique: string | null
          title: string
          updated_at: string
          uses: string[]
          width_cm: number | null
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          created_at?: string
          customisation?: string | null
          depth_cm?: number | null
          description?: string | null
          embedding?: string | null
          height_cm?: number | null
          id?: string
          image_path?: string | null
          is_example?: boolean
          maker_id: string
          materials?: string[]
          price?: number | null
          sort_order?: number
          source_url?: string | null
          style_words?: string[]
          technique?: string | null
          title: string
          updated_at?: string
          uses?: string[]
          width_cm?: number | null
        }
        Update: {
          available?: boolean
          created_at?: string
          customisation?: string | null
          depth_cm?: number | null
          description?: string | null
          embedding?: string | null
          height_cm?: number | null
          id?: string
          image_path?: string | null
          is_example?: boolean
          maker_id?: string
          materials?: string[]
          price?: number | null
          sort_order?: number
          source_url?: string | null
          style_words?: string[]
          technique?: string | null
          title?: string
          updated_at?: string
          uses?: string[]
          width_cm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pieces_maker_id_fkey"
            columns: ["maker_id"]
            isOneToOne: false
            referencedRelation: "makers"
            referencedColumns: ["id"]
          },
        ]
      }
      promotions: {
        Row: {
          budget_eur: number | null
          created_at: string
          ends_at: string | null
          id: string
          maker_id: string
          piece_id: string | null
          price_per_request_eur: number
          starts_at: string | null
          status: string
          target_type: string
          target_value: string
        }
        ComputedFields: never
        Insert: {
          budget_eur?: number | null
          created_at?: string
          ends_at?: string | null
          id?: string
          maker_id: string
          piece_id?: string | null
          price_per_request_eur: number
          starts_at?: string | null
          status?: string
          target_type: string
          target_value: string
        }
        Update: {
          budget_eur?: number | null
          created_at?: string
          ends_at?: string | null
          id?: string
          maker_id?: string
          piece_id?: string | null
          price_per_request_eur?: number
          starts_at?: string | null
          status?: string
          target_type?: string
          target_value?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotions_maker_id_fkey"
            columns: ["maker_id"]
            isOneToOne: false
            referencedRelation: "makers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotions_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "pieces"
            referencedColumns: ["id"]
          },
        ]
      }
      requests: {
        Row: {
          brief_id: string | null
          buyer_contact_id: string
          created_at: string
          id: string
          maker_id: string
          message: string | null
          piece_id: string | null
          promotion_id: string | null
          ref: string | null
          reminded_at: string | null
          responded_at: string | null
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          brief_id?: string | null
          buyer_contact_id: string
          created_at?: string
          id?: string
          maker_id: string
          message?: string | null
          piece_id?: string | null
          promotion_id?: string | null
          ref?: string | null
          reminded_at?: string | null
          responded_at?: string | null
          source: string
          status?: string
        }
        Update: {
          brief_id?: string | null
          buyer_contact_id?: string
          created_at?: string
          id?: string
          maker_id?: string
          message?: string | null
          piece_id?: string | null
          promotion_id?: string | null
          ref?: string | null
          reminded_at?: string | null
          responded_at?: string | null
          source?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "requests_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_buyer_contact_id_fkey"
            columns: ["buyer_contact_id"]
            isOneToOne: false
            referencedRelation: "buyer_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_maker_id_fkey"
            columns: ["maker_id"]
            isOneToOne: false
            referencedRelation: "makers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "pieces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      my_buyer_contact_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      my_maker_id: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      [_ in never]: never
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
