-- ===== 20260101000000_storage_resume_bucket.sql =====
-- Private bucket for freelancer resumes (access controlled by storage.objects policies below).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'job-resumes', 'job-resumes', false, 5242880,
  ARRAY['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']
) ON CONFLICT (id) DO NOTHING;


-- ===== 20260101000001_create_profiles.sql =====
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  mobile text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, mobile)
  VALUES (NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'mobile');
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ===== 20260101000002_create_jobs.sql =====
CREATE TABLE public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL,
  title text NOT NULL,
  company text NOT NULL,
  category text NOT NULL,
  budget numeric NOT NULL CHECK (budget > 0),
  budget_type text NOT NULL DEFAULT 'Fixed',
  duration text,
  description text NOT NULL,
  skills text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','accepted')),
  freelancer_id uuid,
  freelancer_name text,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jobs_client_idx ON public.jobs(client_id);
CREATE INDEX jobs_freelancer_idx ON public.jobs(freelancer_id);
CREATE INDEX jobs_created_idx ON public.jobs(created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jobs TO authenticated;
GRANT SELECT ON public.jobs TO anon;
GRANT ALL ON public.jobs TO service_role;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view jobs" ON public.jobs FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Users post own jobs" ON public.jobs FOR INSERT TO authenticated WITH CHECK (auth.uid() = client_id AND status = 'open' AND freelancer_id IS NULL);
CREATE POLICY "Owners update own jobs" ON public.jobs FOR UPDATE TO authenticated USING (auth.uid() = client_id) WITH CHECK (auth.uid() = client_id);
CREATE POLICY "Owners delete own jobs" ON public.jobs FOR DELETE TO authenticated USING (auth.uid() = client_id);

CREATE OR REPLACE FUNCTION public.accept_job(_job_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _name text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Please log in first'; END IF;
  SELECT full_name INTO _name FROM public.profiles WHERE id = _uid;
  UPDATE public.jobs SET status='accepted', freelancer_id=_uid, freelancer_name=COALESCE(_name,'Freelancer'), accepted_at=now()
   WHERE id=_job_id AND status='open' AND client_id <> _uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'This job is no longer available'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.accept_job(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.accept_job(uuid) TO authenticated;

-- ===== 20260101000003_jobs_signed_in_read.sql =====
DROP POLICY "Anyone can view jobs" ON public.jobs;
REVOKE SELECT ON public.jobs FROM anon;
CREATE POLICY "Signed-in users view jobs" ON public.jobs FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);

-- ===== 20260101000004_job_requests.sql =====
ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS jobs_status_check;
ALTER TABLE public.jobs ADD CONSTRAINT jobs_status_check CHECK (status IN ('open','accepted','in_progress'));

CREATE TABLE public.job_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  freelancer_id uuid NOT NULL,
  freelancer_name text NOT NULL,
  message text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, freelancer_id)
);
CREATE INDEX job_requests_freelancer_idx ON public.job_requests(freelancer_id);
GRANT SELECT ON public.job_requests TO authenticated;
GRANT ALL ON public.job_requests TO service_role;
ALTER TABLE public.job_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Freelancer or job owner views requests" ON public.job_requests FOR SELECT TO authenticated
  USING (auth.uid() = freelancer_id OR EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.client_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.request_job(_job_id uuid, _message text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _name text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Please log in first'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.jobs WHERE id=_job_id AND status='open' AND client_id <> _uid) THEN
    RAISE EXCEPTION 'This job is not open for requests';
  END IF;
  SELECT full_name INTO _name FROM public.profiles WHERE id=_uid;
  INSERT INTO public.job_requests(job_id, freelancer_id, freelancer_name, message)
  VALUES (_job_id, _uid, COALESCE(NULLIF(_name,''),'Freelancer'), NULLIF(left(trim(_message),500),''))
  ON CONFLICT (job_id, freelancer_id) DO NOTHING;
END $$;

CREATE OR REPLACE FUNCTION public.accept_request(_request_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.job_requests;
BEGIN
  SELECT * INTO r FROM public.job_requests WHERE id=_request_id AND status='pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'Request not found'; END IF;
  UPDATE public.jobs SET status='in_progress', freelancer_id=r.freelancer_id, freelancer_name=r.freelancer_name, accepted_at=now()
   WHERE id=r.job_id AND client_id=auth.uid() AND status='open';
  IF NOT FOUND THEN RAISE EXCEPTION 'Only the job owner can accept, and the job must be open'; END IF;
  UPDATE public.job_requests SET status = CASE WHEN id=r.id THEN 'accepted' ELSE 'declined' END WHERE job_id=r.job_id;
END $$;

REVOKE ALL ON FUNCTION public.request_job(uuid, text) FROM public, anon;
REVOKE ALL ON FUNCTION public.accept_request(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.request_job(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_request(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.accept_job(uuid) FROM authenticated;
COMMENT ON FUNCTION public.accept_job(uuid) IS 'DEPRECATED: replaced by request_job + accept_request';

-- ===== 20260101000005_resume_applications_and_client_responses.sql =====
ALTER TABLE public.job_requests ADD COLUMN resume_path text;
ALTER TABLE public.job_requests ADD COLUMN resume_name text;

CREATE POLICY "Applicants upload own resumes" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'job-resumes' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Applicant and client read resumes" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'job-resumes' AND ((storage.foldername(name))[1] = auth.uid()::text OR EXISTS (SELECT 1 FROM public.job_requests r JOIN public.jobs j ON j.id = r.job_id WHERE r.resume_path = name AND j.client_id = auth.uid())));
CREATE POLICY "Applicants delete unattached resumes" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'job-resumes' AND (storage.foldername(name))[1] = auth.uid()::text AND NOT EXISTS (SELECT 1 FROM public.job_requests r WHERE r.resume_path = name));

CREATE OR REPLACE FUNCTION public.apply_job(_job_id uuid, _resume_path text, _resume_name text, _message text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _name text; _job public.jobs;
BEGIN
 IF _uid IS NULL THEN RAISE EXCEPTION 'Please log in first'; END IF;
 SELECT * INTO _job FROM public.jobs WHERE id = _job_id FOR UPDATE;
 IF NOT FOUND OR _job.status <> 'open' OR _job.client_id = _uid THEN RAISE EXCEPTION 'This job is not open for applications'; END IF;
 IF _resume_path IS NULL OR split_part(_resume_path, '/', 1) <> _uid::text OR NULLIF(trim(_resume_name), '') IS NULL OR (split_part(_resume_path, '/', 2) <> 's3' AND NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'job-resumes' AND name = _resume_path)) THEN RAISE EXCEPTION 'Please upload your resume first'; END IF;
 IF EXISTS (SELECT 1 FROM public.job_requests WHERE job_id = _job_id AND freelancer_id = _uid) THEN RAISE EXCEPTION 'You have already applied to this job'; END IF;
 SELECT full_name INTO _name FROM public.profiles WHERE id = _uid;
 INSERT INTO public.job_requests(job_id, freelancer_id, freelancer_name, message, resume_path, resume_name)
 VALUES (_job_id, _uid, COALESCE(NULLIF(_name,''),'Freelancer'), NULLIF(left(trim(_message),2000),''), _resume_path, left(_resume_name,255));
END $$;
REVOKE ALL ON FUNCTION public.apply_job(uuid,text,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.apply_job(uuid,text,text,text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.request_job(uuid,text) FROM authenticated;
COMMENT ON FUNCTION public.request_job(uuid,text) IS 'DEPRECATED: replaced by apply_job requiring a private resume';

CREATE OR REPLACE FUNCTION public.accept_request(_request_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.job_requests; _job public.jobs;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first'; END IF;
 SELECT * INTO r FROM public.job_requests WHERE id = _request_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Application not found'; END IF;
 SELECT * INTO _job FROM public.jobs WHERE id = r.job_id FOR UPDATE;
 IF _job.client_id <> auth.uid() OR _job.status <> 'open' THEN RAISE EXCEPTION 'Only the client can select a freelancer for an open job'; END IF;
 SELECT * INTO r FROM public.job_requests WHERE id = _request_id FOR UPDATE;
 IF r.status <> 'pending' THEN RAISE EXCEPTION 'This application has already been reviewed'; END IF;
 UPDATE public.jobs SET status='in_progress', freelancer_id=r.freelancer_id, freelancer_name=r.freelancer_name, accepted_at=now() WHERE id=r.job_id;
 UPDATE public.job_requests SET status=CASE WHEN id=r.id THEN 'accepted' ELSE 'declined' END WHERE job_id=r.job_id AND status='pending';
END $$;
REVOKE ALL ON FUNCTION public.accept_request(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.accept_request(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.reject_request(_request_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.job_requests; _job public.jobs;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first'; END IF;
 SELECT * INTO r FROM public.job_requests WHERE id=_request_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Application not found'; END IF;
 SELECT * INTO _job FROM public.jobs WHERE id=r.job_id FOR UPDATE;
 IF _job.client_id <> auth.uid() OR _job.status <> 'open' THEN RAISE EXCEPTION 'Only the client can reject applications for an open job'; END IF;
 UPDATE public.job_requests SET status='declined' WHERE id=_request_id AND status='pending';
 IF NOT FOUND THEN RAISE EXCEPTION 'This application has already been reviewed'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.reject_request(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.reject_request(uuid) TO authenticated;

-- ===== 20260101000006_account_experiences.sql =====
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

