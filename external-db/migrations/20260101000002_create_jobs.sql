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