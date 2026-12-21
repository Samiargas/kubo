-- =============================================================================
-- Kubo (CodeLearn PWA) — Migración 002 (Opcional): Cuota atómica del Tutor IA
-- =============================================================================
-- Endurecimiento de seguridad para `public.tutor_usage`:
--   1. Mantiene RLS activo y elimina permisos/políticas de escritura directa
--      (INSERT, UPDATE, DELETE) para `authenticated` — ningún usuario puede
--      reiniciar o alterar su propio contador.
--   2. Conserva solo lectura propia (`SELECT`) mediante `auth.uid() = user_id`.
--   3. Crea la función atómica `public.consume_tutor_usage(...)` que verifica
--      el límite diario y suma 1 en una sola operación (sin race conditions).
--   4. `SECURITY DEFINER` con `SET search_path = ''` y nombres calificados.
--   5. `EXECUTE` restringido únicamente a `authenticated` (porque
--      `/api/tutor` usa la sesión del usuario con cookies vía
--      `createSupabaseServerClient()`).
--
-- Migración idempotente: puede ejecutarse varias veces sin errores.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Reforzar RLS y eliminar escrituras directas en `public.tutor_usage`
-- -----------------------------------------------------------------------------
ALTER TABLE public.tutor_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tutor_usage_insert_own ON public.tutor_usage;
DROP POLICY IF EXISTS tutor_usage_update_own ON public.tutor_usage;
DROP POLICY IF EXISTS tutor_usage_delete_own ON public.tutor_usage;

DROP POLICY IF EXISTS tutor_usage_select_own ON public.tutor_usage;
CREATE POLICY tutor_usage_select_own ON public.tutor_usage
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE ALL ON TABLE public.tutor_usage FROM PUBLIC;
REVOKE ALL ON TABLE public.tutor_usage FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.tutor_usage FROM authenticated;
GRANT SELECT ON TABLE public.tutor_usage TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. Función RPC atómica para verificar e incrementar la cuota diaria UTC
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.consume_tutor_usage(
  p_daily_limit integer DEFAULT 30,
  p_tokens_estimated integer DEFAULT 0,
  p_last_lesson_id text DEFAULT NULL,
  p_last_mode text DEFAULT NULL
)
RETURNS TABLE (
  allowed boolean,
  requests_count integer,
  remaining_daily integer,
  daily_limit integer,
  tokens_estimated integer,
  usage_date date
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
  v_user_id uuid := auth.uid();
  v_usage_date date := (pg_catalog.now() AT TIME ZONE 'UTC')::date;
  v_limit integer := LEAST(GREATEST(COALESCE(p_daily_limit, 30), 1), 500);
  v_tokens integer := LEAST(GREATEST(COALESCE(p_tokens_estimated, 0), 0), 50000);
  v_lesson_id text := NULLIF(pg_catalog.left(pg_catalog.btrim(COALESCE(p_last_lesson_id, '')), 160), '');
  v_mode text := CASE
    WHEN p_last_mode IN ('hint', 'explain_error', 'review_code', 'concept_question')
      THEN p_last_mode
    ELSE NULL
  END;
  v_new_count integer;
  v_new_tokens integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to consume tutor quota'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.tutor_usage AS tu (
    user_id,
    usage_date,
    requests_count,
    tokens_estimated,
    last_lesson_id,
    last_mode
  )
  VALUES (
    v_user_id,
    v_usage_date,
    1,
    v_tokens,
    v_lesson_id,
    v_mode
  )
  ON CONFLICT (user_id, usage_date) DO UPDATE
  SET
    requests_count   = tu.requests_count + 1,
    tokens_estimated = tu.tokens_estimated + EXCLUDED.tokens_estimated,
    last_lesson_id   = COALESCE(EXCLUDED.last_lesson_id, tu.last_lesson_id),
    last_mode        = COALESCE(EXCLUDED.last_mode, tu.last_mode)
  WHERE tu.requests_count < v_limit
  RETURNING tu.requests_count, tu.tokens_estimated
  INTO v_new_count, v_new_tokens;

  IF FOUND THEN
    RETURN QUERY
    SELECT
      true,
      v_new_count,
      GREATEST(v_limit - v_new_count, 0),
      v_limit,
      v_new_tokens,
      v_usage_date;
    RETURN;
  END IF;

  SELECT tu.requests_count, tu.tokens_estimated
  INTO v_new_count, v_new_tokens
  FROM public.tutor_usage AS tu
  WHERE tu.user_id = v_user_id
    AND tu.usage_date = v_usage_date;

  RETURN QUERY
  SELECT
    false,
    COALESCE(v_new_count, v_limit),
    0,
    v_limit,
    COALESCE(v_new_tokens, 0),
    v_usage_date;
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. Permisos estrictos de ejecución
-- -----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.consume_tutor_usage(integer, integer, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.consume_tutor_usage(integer, integer, text, text) FROM anon;
REVOKE ALL ON FUNCTION public.consume_tutor_usage(integer, integer, text, text) FROM service_role;
GRANT EXECUTE ON FUNCTION public.consume_tutor_usage(integer, integer, text, text) TO authenticated;
