
-- 1) Fix privilege escalation via signup metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  user_count INT;
  assigned_role public.app_role;
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name',''), NEW.email);

  SELECT COUNT(*) INTO user_count FROM public.user_roles;
  IF user_count = 0 THEN
    assigned_role := 'super_admin';
  ELSE
    -- NEVER trust client-supplied metadata for role assignment.
    assigned_role := 'receptionist';
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, assigned_role);
  RETURN NEW;
END;
$$;

-- 2) Helper: is the current user a known staff member (has any role)?
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id);
$$;

REVOKE ALL ON FUNCTION public.is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

-- 3) Replace permissive policies with staff-role checks

-- patients
DROP POLICY IF EXISTS "staff all patients" ON public.patients;
CREATE POLICY "staff read patients" ON public.patients
  FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "staff insert patients" ON public.patients
  FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "staff update patients" ON public.patients
  FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "admin delete patients" ON public.patients
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));

-- receipts
DROP POLICY IF EXISTS "staff all receipts" ON public.receipts;
CREATE POLICY "staff read receipts" ON public.receipts
  FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "staff insert receipts" ON public.receipts
  FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "staff update receipts" ON public.receipts
  FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "admin delete receipts" ON public.receipts
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));

-- receipt_items
DROP POLICY IF EXISTS "staff receipt items" ON public.receipt_items;
CREATE POLICY "staff read receipt items" ON public.receipt_items
  FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "staff insert receipt items" ON public.receipt_items
  FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "staff update receipt items" ON public.receipt_items
  FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "admin delete receipt items" ON public.receipt_items
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));

-- payments
DROP POLICY IF EXISTS "staff payments" ON public.payments;
CREATE POLICY "staff read payments" ON public.payments
  FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "staff insert payments" ON public.payments
  FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "admin update payments" ON public.payments
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'super_admin')) WITH CHECK (public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "admin delete payments" ON public.payments
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));

-- receipt_counters (only server/trigger should touch; deny direct client writes)
DROP POLICY IF EXISTS "staff counters" ON public.receipt_counters;
-- No policies = no access for authenticated/anon. service_role bypasses RLS.
-- The next_receipt_number() SECURITY DEFINER function still updates it.

-- doctors: writes restricted to staff (SELECT already allowed to all authenticated)
DROP POLICY IF EXISTS "staff write doctors" ON public.doctors;
CREATE POLICY "staff insert doctors" ON public.doctors
  FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));

-- 4) Lock down EXECUTE on SECURITY DEFINER functions
REVOKE ALL ON FUNCTION public.next_receipt_number() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.next_receipt_number() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Trigger functions do not need public EXECUTE
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.recalc_receipt_from_payments() FROM PUBLIC, anon, authenticated;
