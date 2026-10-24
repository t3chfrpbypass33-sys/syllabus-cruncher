-- Per-notion spaced repetition and anti-farming XP cap.
-- Existing scores/XP are never reduced; the cap only limits future gains to 100 XP
-- per user, per section, per Libreville calendar day.
CREATE TABLE IF NOT EXISTS public.quiz_review_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  concept_key text NOT NULL,
  concept text NOT NULL,
  last_question text NOT NULL,
  citation_exacte_cours text NOT NULL,
  successive_successes integer NOT NULL DEFAULT 0 CHECK (successive_successes >= 0),
  interval_days integer NOT NULL DEFAULT 1 CHECK (interval_days IN (1,3,7,14,30)),
  due_date date NOT NULL DEFAULT (CURRENT_DATE + 1),
  mastered boolean NOT NULL DEFAULT false,
  last_reviewed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, section_id, concept_key)
);
CREATE INDEX IF NOT EXISTS quiz_review_items_owner_due_idx
  ON public.quiz_review_items(user_id, due_date, section_id);
ALTER TABLE public.quiz_review_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS quiz_review_items_read_own ON public.quiz_review_items;
CREATE POLICY quiz_review_items_read_own ON public.quiz_review_items
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
REVOKE INSERT, UPDATE, DELETE ON public.quiz_review_items FROM anon, authenticated;
GRANT SELECT ON public.quiz_review_items TO authenticated;
GRANT ALL ON public.quiz_review_items TO service_role;

CREATE OR REPLACE FUNCTION public.get_quiz_progress_status()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT jsonb_build_object('active', true, 'version', 2)
$$;
REVOKE ALL ON FUNCTION public.get_quiz_progress_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_quiz_progress_status() TO authenticated, service_role;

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
  v_raw_xp integer := 5;
  v_xp integer := 0;
  v_i integer;
  v_answer integer;
  v_correct integer;
  v_difficulty text;
  v_syllabus_id uuid;
  v_today date := (clock_timestamp() AT TIME ZONE 'Africa/Libreville')::date;
  v_midnight timestamptz;
  v_next_midnight timestamptz;
  v_last date;
  v_streak integer;
  v_total_xp integer;
  v_percentage integer;
  v_submission_id uuid;
  v_review boolean;
  v_section_xp_today integer := 0;
  v_concept text;
  v_question text;
  v_citation text;
  v_concept_key text;
  v_interval integer;
  v_successes integer;
  v_mastered boolean;
  v_review_due date;
  v_is_wrong boolean;
  v_review_rec record;
BEGIN
  IF p_user_id IS NULL OR p_session_id IS NULL OR jsonb_typeof(p_answers) <> 'array'
     OR jsonb_typeof(COALESCE(p_notions, '[]'::jsonb)) <> 'array' THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_input');
  END IF;

  SELECT * INTO v_session
  FROM public.quiz_sessions WHERE id = p_session_id AND user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'error', 'session_not_found'); END IF;
  IF v_session.completed_at IS NOT NULL THEN RETURN jsonb_build_object('success', false, 'error', 'already_completed'); END IF;

  v_questions := v_session.quiz->'questions';
  IF jsonb_typeof(v_questions) <> 'array' THEN RETURN jsonb_build_object('success', false, 'error', 'invalid_quiz'); END IF;
  v_count := jsonb_array_length(v_questions);
  IF v_count NOT BETWEEN 5 AND 10 OR jsonb_array_length(p_answers) <> v_count THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_answer_count');
  END IF;

  SELECT sec.syllabus_id INTO v_syllabus_id
  FROM public.sections sec JOIN public.syllabi sy ON sy.id = sec.syllabus_id
  WHERE sec.id = v_session.section_id AND sy.user_id = p_user_id;
  IF v_syllabus_id IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'section_not_owned'); END IF;

  -- Lock the user's profile before XP calculation to serialize simultaneous quiz completions.
  SELECT quiz_last_activity_date, quiz_streak INTO v_last, v_streak
  FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'error', 'profile_not_found'); END IF;

  FOR v_i IN 0..v_count - 1 LOOP
    IF jsonb_typeof(p_answers->v_i) <> 'number' OR jsonb_typeof(v_questions->v_i) <> 'object' THEN
      RETURN jsonb_build_object('success', false, 'error', 'invalid_answer');
    END IF;
    v_answer := (p_answers->>v_i)::integer;
    v_correct := (v_questions->v_i->>'reponse_correcte_index')::integer;
    IF v_answer NOT BETWEEN 0 AND 3 OR v_correct NOT BETWEEN 0 AND 3 THEN
      RETURN jsonb_build_object('success', false, 'error', 'invalid_answer');
    END IF;
    IF v_answer = v_correct THEN
      v_score := v_score + 1;
      v_difficulty := COALESCE(v_questions->v_i->>'difficulte', 'standard');
      v_raw_xp := v_raw_xp + CASE v_difficulty WHEN 'facile' THEN 8 WHEN 'difficile' THEN 13 ELSE 10 END;
    END IF;
  END LOOP;

  SELECT EXISTS (
    SELECT 1 FROM public.quiz_submissions
    WHERE user_id = p_user_id AND section_id = v_session.section_id
  ) INTO v_review;
  IF v_review THEN v_raw_xp := v_raw_xp + LEAST(10, CEIL((v_raw_xp - 5) * 0.1)::integer); END IF;

  -- 100 XP per section/day. No negative XP and no penalty for wrong answers.
  v_midnight := (v_today::timestamp AT TIME ZONE 'Africa/Libreville');
  v_next_midnight := ((v_today + 1)::timestamp AT TIME ZONE 'Africa/Libreville');
  SELECT COALESCE(SUM(xp_earned), 0)::integer INTO v_section_xp_today
  FROM public.quiz_submissions
  WHERE user_id = p_user_id AND section_id = v_session.section_id
    AND created_at >= v_midnight AND created_at < v_next_midnight;
  v_xp := GREATEST(0, LEAST(v_raw_xp, 100 - v_section_xp_today));
  v_percentage := ROUND(v_score::numeric / v_count * 100);

  -- One reminder per concept per quiz, avoiding accidental multiple successes
  -- when a concept appears in several questions of the same attempt.
  FOR v_review_rec IN
    SELECT
      COALESCE(q->'approfondissement'->>'concept_cle', q->>'question', 'Notion à revoir') AS concept,
      min(COALESCE(q->>'question', 'Question')) AS question,
      min(COALESCE(q->>'citation_exacte_cours', '')) AS citation,
      bool_or((p_answers->>((item.ordinality - 1)::integer))::integer <> (q->>'reponse_correcte_index')::integer) AS is_wrong
    FROM jsonb_array_elements(v_questions) WITH ORDINALITY AS item(q, ordinality)
    GROUP BY 1
  LOOP
    v_concept := v_review_rec.concept;
    v_question := v_review_rec.question;
    v_citation := v_review_rec.citation;
    v_concept_key := lower(regexp_replace(trim(v_concept), '[^[:alnum:]]+', '-', 'g'));
    v_is_wrong := v_review_rec.is_wrong;

    IF v_is_wrong THEN
      INSERT INTO public.quiz_review_items(user_id, section_id, concept_key, concept, last_question, citation_exacte_cours, successive_successes, interval_days, due_date, mastered, last_reviewed_at)
      VALUES(p_user_id, v_session.section_id, v_concept_key, v_concept, v_question, v_citation, 0, 1, v_today + 1, false, clock_timestamp())
      ON CONFLICT (user_id, section_id, concept_key) DO UPDATE SET
        concept = EXCLUDED.concept, last_question = EXCLUDED.last_question,
        citation_exacte_cours = EXCLUDED.citation_exacte_cours,
        successive_successes = 0, interval_days = 1, due_date = v_today + 1,
        mastered = false, last_reviewed_at = clock_timestamp();
    ELSE
      SELECT successive_successes, due_date, mastered INTO v_successes, v_review_due, v_mastered
      FROM public.quiz_review_items
      WHERE user_id = p_user_id AND section_id = v_session.section_id AND concept_key = v_concept_key
      FOR UPDATE;
      IF FOUND AND v_percentage >= 80 AND v_today >= v_review_due THEN
        v_successes := LEAST(v_successes + 1, 4);
        v_interval := CASE v_successes WHEN 1 THEN 3 WHEN 2 THEN 7 WHEN 3 THEN 14 ELSE 30 END;
        v_mastered := v_successes >= 4;
        UPDATE public.quiz_review_items SET
          concept = v_concept, last_question = v_question, citation_exacte_cours = v_citation,
          successive_successes = v_successes, interval_days = v_interval,
          due_date = v_today + v_interval, mastered = v_mastered,
          last_reviewed_at = clock_timestamp()
        WHERE user_id = p_user_id AND section_id = v_session.section_id AND concept_key = v_concept_key;
      END IF;
    END IF;
  END LOOP;

  IF v_last = v_today THEN v_streak := GREATEST(COALESCE(v_streak, 1), 1);
  ELSIF v_last = v_today - 1 THEN v_streak := COALESCE(v_streak, 0) + 1;
  ELSE v_streak := 1; END IF;

  INSERT INTO public.quiz_submissions(quiz_session_id,user_id,section_id,syllabus_id,score,total,percentage,xp_earned,notions_a_revoir)
  VALUES(v_session.id,p_user_id,v_session.section_id,v_syllabus_id,v_score,v_count,v_percentage,v_xp,COALESCE(p_notions,'[]'::jsonb))
  RETURNING id INTO v_submission_id;
  UPDATE public.quiz_sessions SET completed_at = clock_timestamp() WHERE id = v_session.id;
  UPDATE public.profiles SET total_xp = COALESCE(total_xp,0) + v_xp, quiz_streak = v_streak, quiz_last_activity_date = v_today
  WHERE id = p_user_id RETURNING total_xp INTO v_total_xp;

  RETURN jsonb_build_object('success',true,'submission_id',v_submission_id,'score',v_score,'total',v_count,
    'percentage',v_percentage,'xp_earned',v_xp,'raw_xp',v_raw_xp,'section_xp_today',v_section_xp_today + v_xp,
    'section_daily_xp_cap',100,'total_xp',v_total_xp,'streak',v_streak);
END;
$$;
REVOKE ALL ON FUNCTION public.record_quiz_completion(uuid, uuid, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_quiz_completion(uuid, uuid, jsonb, jsonb) TO service_role;
