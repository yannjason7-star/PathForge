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
      appointments: {
        Row: {
          agenda_notes: string | null
          created_at: string | null
          date_time: string
          id: string
          incube_id: string | null
          incube_message: string | null
          meet_link: string | null
          meeting_url: string | null
          mentor_id: string | null
          mentor_notes: string | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          agenda_notes?: string | null
          created_at?: string | null
          date_time: string
          id?: string
          incube_id?: string | null
          incube_message?: string | null
          meet_link?: string | null
          meeting_url?: string | null
          mentor_id?: string | null
          mentor_notes?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          agenda_notes?: string | null
          created_at?: string | null
          date_time?: string
          id?: string
          incube_id?: string | null
          incube_message?: string | null
          meet_link?: string | null
          meeting_url?: string | null
          mentor_id?: string | null
          mentor_notes?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_incube_id_fkey"
            columns: ["incube_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          id: string
          new_data: Json | null
          occurred_at: string
          old_data: Json | null
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          id?: string
          new_data?: Json | null
          occurred_at?: string
          old_data?: Json | null
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          id?: string
          new_data?: Json | null
          occurred_at?: string
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverables: {
        Row: {
          created_at: string | null
          feedback_mentor: string | null
          file_url: string
          id: string
          project_id: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          feedback_mentor?: string | null
          file_url: string
          id?: string
          project_id?: string | null
          status?: string | null
        }
        Update: {
          created_at?: string | null
          feedback_mentor?: string | null
          file_url?: string
          id?: string
          project_id?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deliverables_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      formations: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          file_url: string | null
          id: string
          resource_type: string | null
          resource_url: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          file_url?: string | null
          id?: string
          resource_type?: string | null
          resource_url?: string | null
          title: string
          type: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          file_url?: string | null
          id?: string
          resource_type?: string | null
          resource_url?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "formations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number | null
          created_at: string | null
          entreprise_id: string | null
          file_url: string | null
          id: string
          status: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string | null
          entreprise_id?: string | null
          file_url?: string | null
          id?: string
          status?: string | null
          title?: string | null
        }
        Update: {
          amount?: number | null
          created_at?: string | null
          entreprise_id?: string | null
          file_url?: string | null
          id?: string
          status?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mentor_availability: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          is_active: boolean
          mentor_id: string
          start_time: string
          time_zone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          is_active?: boolean
          mentor_id: string
          start_time: string
          time_zone: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          is_active?: boolean
          mentor_id?: string
          start_time?: string
          time_zone?: string
        }
        Relationships: [
          {
            foreignKeyName: "mentor_availability_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string | null
          id: string
          is_read: boolean | null
          read_at: string | null
          receiver_id: string | null
          sender_id: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          read_at?: string | null
          receiver_id?: string | null
          sender_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          read_at?: string | null
          receiver_id?: string | null
          sender_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          entity_id: string | null
          id: string
          kind: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          entity_id?: string | null
          id?: string
          kind: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          entity_id?: string | null
          id?: string
          kind?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          bio: string | null
          company_name: string | null
          created_at: string | null
          email: string | null
          expertise: string | null
          first_name: string | null
          id: string
          last_name: string | null
          "position": string | null
          role: string
          status: string | null
          years_experience: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          company_name?: string | null
          created_at?: string | null
          email?: string | null
          expertise?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          "position"?: string | null
          role: string
          status?: string | null
          years_experience?: string | null
        }
        Update: {
          bio?: string | null
          company_name?: string | null
          created_at?: string | null
          email?: string | null
          expertise?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          "position"?: string | null
          role?: string
          status?: string | null
          years_experience?: string | null
        }
        Relationships: []
      }
      progressions: {
        Row: {
          completed_at: string | null
          formation_id: string | null
          id: string
          is_completed: boolean | null
          score_quiz: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          formation_id?: string | null
          id?: string
          is_completed?: boolean | null
          score_quiz?: number | null
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          formation_id?: string | null
          id?: string
          is_completed?: boolean | null
          score_quiz?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "progressions_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progressions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          incube_id: string | null
          mentor_id: string | null
          needs: string | null
          sector: string | null
          status: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          incube_id?: string | null
          mentor_id?: string | null
          needs?: string | null
          sector?: string | null
          status?: string | null
          title: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          incube_id?: string | null
          mentor_id?: string | null
          needs?: string | null
          sector?: string | null
          status?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_incube_id_fkey"
            columns: ["incube_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          correct_answer: string
          formation_id: string
          id: string
          options: NonNullable<Json>
          question_text: string
        }
        ComputedFields: never
        Insert: {
          correct_answer: string
          formation_id: string
          id?: string
          options: NonNullable<Json>
          question_text: string
        }
        Update: {
          correct_answer?: string
          formation_id?: string
          id?: string
          options?: NonNullable<Json>
          question_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          created_at: string | null
          id: string
          incube_id: string
          is_completed: boolean
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          incube_id: string
          is_completed?: boolean
          title: string
        }
        Update: {
          created_at?: string | null
          id?: string
          incube_id?: string
          is_completed?: boolean
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_incube_id_fkey"
            columns: ["incube_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      audit_recent_activity: {
        Row: {
          action: string | null
          actor_id: string | null
          id: string | null
          new_data: Json | null
          occurred_at: string | null
          old_data: Json | null
          record_id: string | null
          table_name: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          actor_id?: string | null
          id?: string | null
          new_data?: Json | null
          occurred_at?: string | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string | null
        }
        Update: {
          action?: string | null
          actor_id?: string | null
          id?: string | null
          new_data?: Json | null
          occurred_at?: string | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_update_profile: {
        Args: { p_profile_id: string; p_role: string; p_status: string }
        Returns: Json
      }
      book_mentor_slot: {
        Args: {
          p_agenda_notes: string
          p_date_time: string
          p_mentor_id: string
        }
        Returns: string
      }
      cancel_appointment: { Args: { p_appointment_id: string }; Returns: Json }
      complete_onboarding: {
        Args: {
          p_bio?: string | null
          p_company_name?: string | null
          p_expertise?: string | null
          p_first_name: string
          p_last_name: string
          p_position?: string | null
          p_project_description?: string | null
          p_project_needs?: string | null
          p_project_sector?: string | null
          p_project_title?: string | null
          p_role: string
          p_years_experience?: string | null
        }
        Returns: Json
      }
      get_mentor_booked_slots: {
        Args: { p_mentor_id: string }
        Returns: {
          date_time: string
        }[]
      }
      get_mentor_slots: {
        Args: { p_mentor_id: string }
        Returns: {
          date_time: string
          end_time: string
          is_booked: boolean
          time_zone: string
        }[]
      }
      is_active_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_active_enterprise: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_active_incube: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_active_mentor: { Args: Record<PropertyKey, never>; Returns: boolean }
      mark_all_notifications_read: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      mark_mentor_message_read: {
        Args: { p_message_id: string }
        Returns: Json
      }
      mark_mentor_notification_read: {
        Args: { p_notification_id: string }
        Returns: Json
      }
      propose_mentor_appointment: {
        Args: { p_date_time: string; p_mentor_id: string; p_message: string }
        Returns: string
      }
      submit_mentor_feedback: {
        Args: { p_deliverable_id: string; p_feedback: string }
        Returns: Json
      }
      update_mentor_appointment: {
        Args: {
          p_appointment_id: string
          p_meeting_url?: string | null
          p_status: string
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
