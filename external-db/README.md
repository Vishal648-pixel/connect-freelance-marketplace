# Database setup for your own Supabase project

CONNECT talks directly to your Supabase project (URL and publishable key in
`src/integrations/external-supabase/client.ts`). Run `setup.sql` once in your
Supabase SQL editor to create the tables, security rules, functions and the
private `job-resumes` storage bucket. The `migrations/` folder holds the same
SQL split into steps.

In Supabase → Authentication → URL Configuration, add your Lovable preview and
published URLs to the allowed redirect URLs so sign-in, Google and password
reset links return to the app.
