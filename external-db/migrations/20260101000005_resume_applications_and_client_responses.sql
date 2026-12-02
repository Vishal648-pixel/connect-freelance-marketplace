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
 IF _resume_path IS NULL OR split_part(_resume_path, '/', 1) <> _uid::text OR NULLIF(trim(_resume_name), '') IS NULL OR NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'job-resumes' AND name = _resume_path) THEN RAISE EXCEPTION 'Please upload your resume first'; END IF;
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