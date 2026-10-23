-- Atomic, idempotent SingPay payment finalization.
-- The function is callable only by the server-side Supabase service role.
CREATE OR REPLACE FUNCTION public.finalize_singpay_payment(
  p_reference text,
  p_singpay_id text,
  p_status text,
  p_result text,
  p_raw_response jsonb DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_payment public.payments%ROWTYPE;
  v_tier text;
  v_duration_days integer;
  v_now timestamptz := clock_timestamp();
  v_end timestamptz;
BEGIN
  IF p_status NOT IN ('success', 'failed') THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_status');
  END IF;

  SELECT * INTO v_payment
  FROM public.payments
  WHERE reference = p_reference
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'payment_not_found');
  END IF;

  IF v_payment.status = 'success' THEN
    RETURN jsonb_build_object('success', true, 'status', 'already_processed');
  END IF;
  IF v_payment.status <> 'pending' THEN
    RETURN jsonb_build_object('success', true, 'status', 'already_terminal');
  END IF;

  IF p_status = 'failed' THEN
    UPDATE public.payments
    SET status = 'failed',
        singpay_id = COALESCE(p_singpay_id, singpay_id),
        singpay_result = p_result,
        raw_response = p_raw_response,
        updated_at = v_now
    WHERE id = v_payment.id;

    RETURN jsonb_build_object('success', true, 'status', 'failed');
  END IF;

  v_tier := COALESCE(NULLIF(v_payment.plan_id, ''), NULLIF(v_payment.plan, ''));
  IF v_tier NOT IN ('pro', 'premium') THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_plan');
  END IF;

  v_duration_days := CASE
    WHEN lower(COALESCE(NULLIF(v_payment.billing, ''), NULLIF(v_payment.billing_cycle, ''), 'monthly')) IN ('annual', 'yearly', 'year') THEN 365
    ELSE 30
  END;

  SELECT GREATEST(COALESCE(subscription_end_date, v_now), v_now)
  INTO v_end
  FROM public.profiles
  WHERE id = v_payment.user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment profile missing';
  END IF;
  v_end := v_end + make_interval(days => v_duration_days);

  -- Both the payment transition and entitlement update commit or roll back together.
  UPDATE public.payments
  SET status = 'success',
      singpay_id = COALESCE(p_singpay_id, singpay_id),
      singpay_result = p_result,
      raw_response = p_raw_response,
      updated_at = v_now
  WHERE id = v_payment.id;

  UPDATE public.profiles
  SET tier = v_tier,
      subscription_end_date = v_end
  WHERE id = v_payment.user_id;

  -- Count a promo redemption once, inside the same transaction as the successful payment.
  IF NULLIF(trim(v_payment.promo_code), '') IS NOT NULL THEN
    UPDATE public.promo_codes
    SET uses_count = COALESCE(uses_count, 0) + 1
    WHERE upper(code) = upper(trim(v_payment.promo_code));
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'status', 'success',
    'tier', v_tier,
    'subscription_end_date', v_end
  );
END;
$$;

REVOKE ALL ON FUNCTION public.finalize_singpay_payment(text, text, text, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.finalize_singpay_payment(text, text, text, text, jsonb) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_singpay_payment(text, text, text, text, jsonb) TO service_role;
