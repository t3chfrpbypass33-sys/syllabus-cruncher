-- Persistent quiz sessions, score history, review notions and XP.
-- Uses existing public.profiles.id, sections.id, syllabi.id and syllabi.user_id relationships.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS total_xp integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS quiz_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS quiz_last_activity_date date;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_total_xp_nonnegative') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_total_xp_nonnegative CHECK (total_xp >= 0) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_quiz_streak_nonnegative') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_quiz_streak_nonnegative CHECK (quiz_streak >= 0) NOT VALID;
  END IF;
END $$;
ALTER TABLE public.profiles VALIDATE CONSTRAINT profiles_total_xp_nonnegative;
ALTER TABLE public.profiles VALIDATE CONSTRAINT profiles_quiz_streak_nonnegative;

CREATE TABLE IF NOT EXISTS public.quiz_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  quiz jsonb NOT NULL CHECK (jsonb_typeof(quiz->'questions') = 'array'),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS quiz_sessions_owner_section_idx ON public.quiz_sessions(user_id, section_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.quiz_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_session_id uuid NOT NULL UNIQUE REFERENCES public.quiz_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  syllabus_id uuid NOT NULL REFERENCES public.syllabi(id) ON DELETE CASCADE,
  score integer NOT NULL CHECK (score >= 0),
  total integer NOT NULL CHECK (total BETWEEN 5 AND 10),
  percentage integer NOT NULL CHECK (percentage BETWEEN 0 AND 100),
  xp_earned integer NOT NULL CHECK (xp_earned >= 0),
  notions_a_revoir jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(notions_a_revoir) = 'array'),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (score <= total)
);
CREATE INDEX IF NOT EXISTS quiz_submissions_owner_created_idx ON public.quiz_submissions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS quiz_submissions_section_created_idx ON public.quiz_submissions(section_id, created_at DESC);
ALTER TABLE public.quiz_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_submissions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS quiz_sessions_read_own ON public.quiz_sessions;
CREATE POLICY quiz_sessions_read_own ON public.quiz_sessions FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS quiz_submissions_read_own ON public.quiz_submissions;
CREATE POLICY quiz_submissions_read_own ON public.quiz_submissions FOR SELECT TO authenticated USING (auth.uid() = user_id);
REVOKE INSERT, UPDATE, DELETE ON public.quiz_sessions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.quiz_submissions FROM anon, authenticated;
GRANT SELECT ON public.quiz_sessions, public.quiz_submissions TO authenticated;
GRANT ALL ON public.quiz_sessions, public.quiz_submissions TO service_role;

CREATE OR REPLACE FUNCTION public.record_quiz_completion(
  p_user_id uuid,
  p_session_id uuid,
  p_answers jsonb,
  p_notions jsonb DEFAULT '[]'::jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_session public.quiz_sessions%ROWTYPE;
  v_questions jsonb;
  v_count integer;
  v_score integer := 0;
  v_xp integer := 5; -- participation; wrong answers never subtract points
  v_level text;
  v_i integer;
  v_answer integer;
  v_correct integer;
  v_difficulty text;
  v_bonus integer := 0;
  v_syllabus_id uuid;
  v_today date := (clock_timestamp() AT TIME ZONE 'Africa/Libreville')::date;
  v_last date;
  v_streak integer;
  v_total_xp integer;
  v_percentage integer;
  v_submission_id uuid;
  v_review boolean;
BEGIN
  IF p_user_id IS NULL OR jsonb_typeof(p_answers) <> 'array' OR jsonb_typeof(COALESCE(p_notions, '[]'::jsonb)) <> 'array' THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_input');
  END IF;
  SELECT * INTO v_session FROM public.quiz_sessions WHERE id = p_session_id AND user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'error', 'session_not_found'); END IF;
  IF v_session.completed_at IS NOT NULL THEN RETURN jsonb_build_object('success', false, 'error', 'already_completed'); END IF;
  v_questions := v_session.quiz->'questions';
  v_count := jsonb_array_length(v_questions);
  IF v_count NOT BETWEEN 5 AND 10 OR jsonb_array_length(p_answers) <> v_count THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_answer_count');
  END IF;
  SELECT sec.syllabus_id INTO v_syllabus_id
  FROM public.sections sec JOIN public.syllabi sy ON sy.id = sec.syllabus_id
  WHERE sec.id = v_session.section_id AND sy.user_id = p_user_id;
  IF v_syllabus_id IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'section_not_owned'); END IF;
  FOR v_i IN 0..v_count - 1 LOOP
    IF jsonb_typeof(p_answers->v_i) <> 'number' THEN RETURN jsonb_build_object('success', false, 'error', 'invalid_answer'); END IF;
    v_answer := (p_answers->>v_i)::integer;
    v_correct := (v_questions->v_i->>'reponse_correcte_index')::integer;
    IF v_answer NOT BETWEEN 0 AND 3 THEN RETURN jsonb_build_object('success', false, 'error', 'invalid_answer'); END IF;
    IF v_answer = v_correct THEN
      v_score := v_score + 1;
      v_difficulty := COALESCE(v_questions->v_i->>'difficulte', 'standard');
      v_xp := v_xp + CASE v_difficulty WHEN 'facile' THEN 8 WHEN 'difficile' THEN 13 ELSE 10 END;
    END IF;
  END LOOP;
  SELECT EXISTS(SELECT 1 FROM public.quiz_submissions WHERE user_id = p_user_id AND section_id = v_session.section_id) INTO v_review;
  IF v_review THEN v_xp := v_xp + LEAST(10, CEIL((v_xp - 5) * 0.1)::integer); END IF;
  v_percentage := ROUND(v_score::numeric / v_count * 100);
  SELECT quiz_last_activity_date, quiz_streak INTO v_last, v_streak FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'error', 'profile_not_found'); END IF;
  IF v_last = v_today THEN v_streak := GREATEST(COALESCE(v_streak, 1), 1);
  ELSIF v_last = v_today - 1 THEN v_streak := COALESCE(v_streak, 0) + 1;
  ELSE v_streak := 1; END IF;
  INSERT INTO public.quiz_submissions(quiz_session_id,user_id,section_id,syllabus_id,score,total,percentage,xp_earned,notions_a_revoir)
  VALUES(v_session.id,p_user_id,v_session.section_id,v_syllabus_id,v_score,v_count,v_percentage,v_xp,COALESCE(p_notions,'[]'::jsonb))
  RETURNING id INTO v_submission_id;
  UPDATE public.quiz_sessions SET completed_at = clock_timestamp() WHERE id = v_session.id;
  UPDATE public.profiles SET total_xp = COALESCE(total_xp,0) + v_xp, quiz_streak = v_streak, quiz_last_activity_date = v_today
  WHERE id = p_user_id RETURNING total_xp INTO v_total_xp;
  RETURN jsonb_build_object('success',true,'submission_id',v_submission_id,'score',v_score,'total',v_count,'percentage',v_percentage,'xp_earned',v_xp,'total_xp',v_total_xp,'streak',v_streak);
END;
$$;
REVOKE ALL ON FUNCTION public.record_quiz_completion(uuid, uuid, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_quiz_completion(uuid, uuid, jsonb, jsonb) TO service_role;
