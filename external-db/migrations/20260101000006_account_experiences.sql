CREATE TABLE public.user_roles (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 role text NOT NULL CHECK (role IN ('freelancer', 'employee'))
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own account choice" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE FUNCTION public.choose_account_type(_role text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE saved_role text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in.'; END IF;
 IF _role IS NULL OR _role NOT IN ('freelancer', 'employee') THEN RAISE EXCEPTION 'Invalid account type.'; END IF;
 INSERT INTO public.user_roles (user_id, role) VALUES (auth.uid(), _role) ON CONFLICT (user_id) DO NOTHING;
 SELECT role INTO saved_role FROM public.user_roles WHERE user_id = auth.uid();
 RETURN saved_role;
END;
$$;
REVOKE ALL ON FUNCTION public.choose_account_type(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.choose_account_type(text) TO authenticated;
CREATE FUNCTION public.assign_signup_account_type() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NEW.raw_user_meta_data ->> 'account_type' IN ('freelancer', 'employee') THEN
  INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, NEW.raw_user_meta_data ->> 'account_type') ON CONFLICT (user_id) DO NOTHING;
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.assign_signup_account_type() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_signup_account_type AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.assign_signup_account_type();
COMMENT ON TABLE public.user_roles IS 'Non-privileged account experience choices; not used to grant job or application permissions.';