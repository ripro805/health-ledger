export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      doctors: {
        Row: {
          created_at: string;
          doctor_name: string;
          doctor_name_key: string | null;
          id: string;
        };
        Insert: {
          created_at?: string;
          doctor_name: string;
          doctor_name_key?: string | null;
          id?: string;
        };
        Update: {
          created_at?: string;
          doctor_name?: string;
          doctor_name_key?: string | null;
          id?: string;
        };
        Relationships: [];
      };
      patients: {
        Row: {
          address: string | null;
          age: number | null;
          created_at: string;
          doctor_id: string | null;
          gender: string | null;
          id: string;
          patient_name: string;
          phone: string;
        };
        Insert: {
          address?: string | null;
          age?: number | null;
          created_at?: string;
          doctor_id?: string | null;
          gender?: string | null;
          id?: string;
          patient_name: string;
          phone: string;
        };
        Update: {
          address?: string | null;
          age?: number | null;
          created_at?: string;
          doctor_id?: string | null;
          gender?: string | null;
          id?: string;
          patient_name?: string;
          phone?: string;
        };
        Relationships: [
          {
            foreignKeyName: "patients_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          id: string;
          payment_date: string;
          receipt_id: string;
          received_by: string | null;
        };
        Insert: {
          amount: number;
          id?: string;
          payment_date?: string;
          receipt_id: string;
          received_by?: string | null;
        };
        Update: {
          amount?: number;
          id?: string;
          payment_date?: string;
          receipt_id?: string;
          received_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payments_receipt_id_fkey";
            columns: ["receipt_id"];
            isOneToOne: false;
            referencedRelation: "receipts";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          name: string;
          status: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          id: string;
          name?: string;
          status?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          name?: string;
          status?: string;
        };
        Relationships: [];
      };
      receipt_counters: {
        Row: {
          last_number: number;
          year: number;
        };
        Insert: {
          last_number?: number;
          year: number;
        };
        Update: {
          last_number?: number;
          year?: number;
        };
        Relationships: [];
      };
      receipt_items: {
        Row: {
          allow_discount: boolean;
          id: string;
          price: number;
          receipt_id: string;
          test_id: string | null;
          test_name: string;
        };
        Insert: {
          allow_discount?: boolean;
          id?: string;
          price: number;
          receipt_id: string;
          test_id?: string | null;
          test_name: string;
        };
        Update: {
          allow_discount?: boolean;
          id?: string;
          price?: number;
          receipt_id?: string;
          test_id?: string | null;
          test_name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "receipt_items_receipt_id_fkey";
            columns: ["receipt_id"];
            isOneToOne: false;
            referencedRelation: "receipts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "receipt_items_test_id_fkey";
            columns: ["test_id"];
            isOneToOne: false;
            referencedRelation: "tests";
            referencedColumns: ["id"];
          },
        ];
      };
      receipts: {
        Row: {
          created_at: string;
          created_by: string | null;
          discount_amount: number;
          discount_percentage: number;
          due_amount: number;
          grand_total: number;
          id: string;
          paid_amount: number;
          patient_id: string;
          payment_status: string;
          receipt_number: string;
          subtotal: number;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          discount_amount?: number;
          discount_percentage?: number;
          due_amount?: number;
          grand_total?: number;
          id?: string;
          paid_amount?: number;
          patient_id: string;
          payment_status?: string;
          receipt_number: string;
          subtotal?: number;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          discount_amount?: number;
          discount_percentage?: number;
          due_amount?: number;
          grand_total?: number;
          id?: string;
          paid_amount?: number;
          patient_id?: string;
          payment_status?: string;
          receipt_number?: string;
          subtotal?: number;
        };
        Relationships: [
          {
            foreignKeyName: "receipts_patient_id_fkey";
            columns: ["patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["id"];
          },
        ];
      };
      tests: {
        Row: {
          allow_discount: boolean;
          created_at: string;
          description: string | null;
          id: string;
          price: number;
          status: string;
          test_name: string;
        };
        Insert: {
          allow_discount?: boolean;
          created_at?: string;
          description?: string | null;
          id?: string;
          price?: number;
          status?: string;
          test_name: string;
        };
        Update: {
          allow_discount?: boolean;
          created_at?: string;
          description?: string | null;
          id?: string;
          price?: number;
          status?: string;
          test_name?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      next_receipt_number: { Args: never; Returns: string };
    };
    Enums: {
      app_role: "super_admin" | "receptionist";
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
    Enums: {
      app_role: ["super_admin", "receptionist"],
    },
  },
} as const;
