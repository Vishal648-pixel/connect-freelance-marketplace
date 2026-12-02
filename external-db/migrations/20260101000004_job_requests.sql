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