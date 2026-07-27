
-- Roles
CREATE TYPE public.app_role AS ENUM ('super_admin','receptionist');

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- User roles
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

-- Profile & role policies
CREATE POLICY "read own profile" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_role(auth.uid(),'super_admin'));
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.has_role(auth.uid(),'super_admin'));
CREATE POLICY "admin insert profiles" ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR id = auth.uid());
CREATE POLICY "admin delete profiles" ON public.profiles FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin'));

CREATE POLICY "read roles self or admin" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'super_admin'));

-- Auto-provision profile + role on signup: first user = super_admin, else receptionist
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
    assigned_role := COALESCE((NEW.raw_user_meta_data->>'role')::public.app_role, 'receptionist');
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, assigned_role);
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Doctors
CREATE TABLE public.doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_name TEXT NOT NULL,
  doctor_name_key TEXT GENERATED ALWAYS AS (lower(trim(doctor_name))) STORED UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.doctors TO authenticated;
GRANT ALL ON public.doctors TO service_role;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read doctors" ON public.doctors FOR SELECT TO authenticated USING (true);
CREATE POLICY "staff write doctors" ON public.doctors FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "admin update doctors" ON public.doctors FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin'));
CREATE POLICY "admin delete doctors" ON public.doctors FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin'));

-- Tests
CREATE TABLE public.tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_name TEXT NOT NULL,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  description TEXT DEFAULT '',
  allow_discount BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tests TO authenticated;
GRANT ALL ON public.tests TO service_role;
ALTER TABLE public.tests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read tests" ON public.tests FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin manage tests" ON public.tests FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin'));

-- Patients
CREATE TABLE public.patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  age INT,
  gender TEXT,
  address TEXT DEFAULT '',
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.patients (phone);
CREATE INDEX ON public.patients (patient_name);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.patients TO authenticated;
GRANT ALL ON public.patients TO service_role;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff all patients" ON public.patients FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Receipts
CREATE TABLE public.receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number TEXT NOT NULL UNIQUE,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  grand_total NUMERIC(12,2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  due_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.receipts (created_at DESC);
CREATE INDEX ON public.receipts (patient_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.receipts TO authenticated;
GRANT ALL ON public.receipts TO service_role;
ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff all receipts" ON public.receipts FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Receipt sequence per year
CREATE TABLE public.receipt_counters (
  year INT PRIMARY KEY,
  last_number INT NOT NULL DEFAULT 0
);
GRANT SELECT, INSERT, UPDATE ON public.receipt_counters TO authenticated;
GRANT ALL ON public.receipt_counters TO service_role;
ALTER TABLE public.receipt_counters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff counters" ON public.receipt_counters FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.next_receipt_number()
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  yr INT := EXTRACT(YEAR FROM now())::INT;
  n INT;
BEGIN
  INSERT INTO public.receipt_counters (year, last_number) VALUES (yr, 1)
  ON CONFLICT (year) DO UPDATE SET last_number = public.receipt_counters.last_number + 1
  RETURNING last_number INTO n;
  RETURN 'DC-' || yr::TEXT || '-' || LPAD(n::TEXT, 6, '0');
END;
$$;

-- Receipt items
CREATE TABLE public.receipt_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_id UUID NOT NULL REFERENCES public.receipts(id) ON DELETE CASCADE,
  test_id UUID REFERENCES public.tests(id) ON DELETE SET NULL,
  test_name TEXT NOT NULL,
  price NUMERIC(12,2) NOT NULL,
  allow_discount BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX ON public.receipt_items (receipt_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.receipt_items TO authenticated;
GRANT ALL ON public.receipt_items TO service_role;
ALTER TABLE public.receipt_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff receipt items" ON public.receipt_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Payments
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_id UUID NOT NULL REFERENCES public.receipts(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  payment_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  received_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);
CREATE INDEX ON public.payments (receipt_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff payments" ON public.payments FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Recalculate receipt totals from payments
CREATE OR REPLACE FUNCTION public.recalc_receipt_from_payments()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  rid UUID := COALESCE(NEW.receipt_id, OLD.receipt_id);
  total_paid NUMERIC(12,2);
  gt NUMERIC(12,2);
  new_due NUMERIC(12,2);
  new_status TEXT;
BEGIN
  SELECT COALESCE(SUM(amount),0) INTO total_paid FROM public.payments WHERE receipt_id = rid;
  SELECT grand_total INTO gt FROM public.receipts WHERE id = rid;
  new_due := GREATEST(gt - total_paid, 0);
  IF total_paid <= 0 THEN new_status := 'unpaid';
  ELSIF new_due <= 0 THEN new_status := 'paid';
  ELSE new_status := 'partial';
  END IF;
  UPDATE public.receipts SET paid_amount = total_paid, due_amount = new_due, payment_status = new_status WHERE id = rid;
  RETURN NULL;
END;
$$;
CREATE TRIGGER payments_recalc AFTER INSERT OR UPDATE OR DELETE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.recalc_receipt_from_payments();

-- Seed a few tests
INSERT INTO public.tests (test_name, price, description, allow_discount) VALUES
  ('Complete Blood Count (CBC)', 500, 'Full blood panel', true),
  ('Blood Sugar (Fasting)', 300, 'FBS test', true),
  ('X-Ray Chest', 1200, 'Chest X-Ray', true),
  ('Lipid Profile', 900, 'Cholesterol panel', true),
  ('Urine Routine', 250, 'Urine analysis', true),
  ('ECG', 800, 'Electrocardiogram', false);
