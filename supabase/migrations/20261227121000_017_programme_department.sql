-- Migration 017: Optional Department Column on Programmes
-- Repeatable and non-destructive. Values remain NULL until institutionally supplied.

ALTER TABLE public.programmes
  ADD COLUMN IF NOT EXISTS department TEXT NULL;
