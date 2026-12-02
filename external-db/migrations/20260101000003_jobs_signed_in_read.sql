DROP POLICY "Anyone can view jobs" ON public.jobs;
REVOKE SELECT ON public.jobs FROM anon;
CREATE POLICY "Signed-in users view jobs" ON public.jobs FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);