-- =============================================================================
-- CodeLearn PWA — Migración 001: Cuentas de usuario y sincronización local-first
-- =============================================================================
-- Esquema reproducible e idempotente para Supabase (PostgreSQL).
-- Aplica:
--   1. Función trigger genérica `public.set_updated_at()`
--   2. Tablas: `profiles`, `learning_progress`, `code_drafts`, `tutor_usage`
--   3. Trigger automático de creación de perfil al registrarse en `auth.users`
--   4. Row Level Security (RLS) estricto con `auth.uid() = user_id`
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Función genérica para actualizar `updated_at`
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. Tabla `public.profiles`
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  display_name text,
  locale text NOT NULL DEFAULT 'es' CHECK (locale IN ('es', 'en')),
  theme text NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  font_size text NOT NULL DEFAULT 'md' CHECK (font_size IN ('sm', 'md', 'lg', 'xl')),
  preferences_updated_at timestamptz NOT NULL DEFAULT '1970-01-01T00:00:00Z',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Tabla `public.learning_progress`
--    Soporta lecciones universales de `/learn` (`item_kind = 'lesson'`)
--    y módulos de `/fundamentals` (`item_kind = 'fundamentals_module'`,
--    `lesson_id` con prefijo `fundamentals::*`).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_progress (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  pack_id text NOT NULL,
  item_kind text NOT NULL DEFAULT 'lesson'
    CHECK (item_kind IN ('lesson', 'fundamentals_module')),
  status text NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started', 'in_progress', 'completed')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  passed_tests integer NOT NULL DEFAULT 0 CHECK (passed_tests >= 0),
  total_tests integer NOT NULL DEFAULT 0 CHECK (total_tests >= 0),
  completed_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_learning_progress_user_kind
  ON public.learning_progress (user_id, item_kind);

CREATE INDEX IF NOT EXISTS idx_learning_progress_user_updated
  ON public.learning_progress (user_id, updated_at DESC);

DROP TRIGGER IF EXISTS trg_learning_progress_updated_at ON public.learning_progress;
CREATE TRIGGER trg_learning_progress_updated_at
  BEFORE UPDATE ON public.learning_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Tabla `public.code_drafts`
--    Soporta borradores por lección/lenguaje (`${lessonId}::${language}`)
--    y borradores del sandbox libre (`sandbox::${languageId}`).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.code_drafts (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  pack_id text NOT NULL,
  code text NOT NULL DEFAULT '',
  cursor_offset integer NULL CHECK (cursor_offset IS NULL OR cursor_offset >= 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_code_drafts_user_updated
  ON public.code_drafts (user_id, updated_at DESC);

DROP TRIGGER IF EXISTS trg_code_drafts_updated_at ON public.code_drafts;
CREATE TRIGGER trg_code_drafts_updated_at
  BEFORE UPDATE ON public.code_drafts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Tabla `public.tutor_usage`
--    Seguimiento diario de consumo del tutor socrático por usuario.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tutor_usage (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  usage_date date NOT NULL DEFAULT (timezone('utc', now()))::date,
  requests_count integer NOT NULL DEFAULT 0 CHECK (requests_count >= 0),
  tokens_estimated integer NOT NULL DEFAULT 0 CHECK (tokens_estimated >= 0),
  last_lesson_id text NULL,
  last_mode text NULL CHECK (
    last_mode IS NULL OR last_mode IN (
      'hint',
      'explain_error',
      'review_code',
      'concept_question'
    )
  ),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (user_id, usage_date)
);

CREATE INDEX IF NOT EXISTS idx_tutor_usage_user_date
  ON public.tutor_usage (user_id, usage_date DESC);

DROP TRIGGER IF EXISTS trg_tutor_usage_updated_at ON public.tutor_usage;
CREATE TRIGGER trg_tutor_usage_updated_at
  BEFORE UPDATE ON public.tutor_usage
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. Creación automática de perfil al registrarse un nuevo usuario
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
      NULLIF(btrim(NEW.raw_user_meta_data ->> 'name'), ''),
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), '')
    )
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 7. Row Level Security (RLS) y políticas estrictas `auth.uid() = user_id`
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutor_usage ENABLE ROW LEVEL SECURITY;

-- Permisos de rol (solo usuarios autenticados)
REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE ALL ON TABLE public.learning_progress FROM anon;
REVOKE ALL ON TABLE public.code_drafts FROM anon;
REVOKE ALL ON TABLE public.tutor_usage FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.learning_progress TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.code_drafts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.tutor_usage TO authenticated;

-- Políticas: profiles
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS profiles_delete_own ON public.profiles;
CREATE POLICY profiles_delete_own ON public.profiles
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Políticas: learning_progress
DROP POLICY IF EXISTS learning_progress_select_own ON public.learning_progress;
CREATE POLICY learning_progress_select_own ON public.learning_progress
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS learning_progress_insert_own ON public.learning_progress;
CREATE POLICY learning_progress_insert_own ON public.learning_progress
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS learning_progress_update_own ON public.learning_progress;
CREATE POLICY learning_progress_update_own ON public.learning_progress
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS learning_progress_delete_own ON public.learning_progress;
CREATE POLICY learning_progress_delete_own ON public.learning_progress
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Políticas: code_drafts
DROP POLICY IF EXISTS code_drafts_select_own ON public.code_drafts;
CREATE POLICY code_drafts_select_own ON public.code_drafts
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS code_drafts_insert_own ON public.code_drafts;
CREATE POLICY code_drafts_insert_own ON public.code_drafts
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS code_drafts_update_own ON public.code_drafts;
CREATE POLICY code_drafts_update_own ON public.code_drafts
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS code_drafts_delete_own ON public.code_drafts;
CREATE POLICY code_drafts_delete_own ON public.code_drafts
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Políticas: tutor_usage
DROP POLICY IF EXISTS tutor_usage_select_own ON public.tutor_usage;
CREATE POLICY tutor_usage_select_own ON public.tutor_usage
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS tutor_usage_insert_own ON public.tutor_usage;
CREATE POLICY tutor_usage_insert_own ON public.tutor_usage
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS tutor_usage_update_own ON public.tutor_usage;
CREATE POLICY tutor_usage_update_own ON public.tutor_usage
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS tutor_usage_delete_own ON public.tutor_usage;
CREATE POLICY tutor_usage_delete_own ON public.tutor_usage
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
