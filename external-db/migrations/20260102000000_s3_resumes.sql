-- Resumes are now stored in Amazon S3. The app uploads them on the server under the
-- freelancer's own folder and records resume_path as '<user id>/s3/<file>'.
-- apply_job still requires the path to belong to the caller; older resumes kept in the
-- job-resumes bucket must still exist there.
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
