-- Migration 001: Foundation Extensions, Trigger Functions, and Core Enums
-- Repeatable and non-destructive.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared trigger function to maintain updated_at in UTC
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Shared trigger function to enforce append-only immutability on ledgers and audit logs
CREATE OR REPLACE FUNCTION public.prevent_ledger_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Table % is append-only; % operations are prohibited.', TG_TABLE_NAME, TG_OP;
END;
$$;

-- Core Enums (created idempotently)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'campus_code') THEN
    CREATE TYPE public.campus_code AS ENUM ('bengaluru', 'patna', 'mangalore');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'campus_rollout_status') THEN
    CREATE TYPE public.campus_rollout_status AS ENUM ('pilot', 'planned', 'active');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM (
      'student',
      'placement_coordinator',
      'head_of_partnerships',
      'student_success',
      'faculty_admin',
      'conduct_panel',
      'appeals_committee',
      'director',
      'super_admin'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'drive_tier') THEN
    CREATE TYPE public.drive_tier AS ENUM ('open', 'standard', 'premium');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'opportunity_category') THEN
    CREATE TYPE public.opportunity_category AS ENUM ('mandatory', 'opt_in', 'selection_based');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'attendance_status') THEN
    CREATE TYPE public.attendance_status AS ENUM ('present', 'late_entry', 'early_exit', 'absent');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'trust_standing') THEN
    CREATE TYPE public.trust_standing AS ENUM (
      'quad_trusted',
      'good_standing',
      'caution',
      'restricted',
      'suspended'
    );
  END IF;
END
$$;
