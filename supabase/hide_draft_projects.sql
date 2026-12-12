-- projects: drafts are readable by admins only; published projects stay public.
-- Safe to re-run.

drop policy if exists projects_select_public on public.projects;
create policy projects_select_public on public.projects
  for select to public
  using (not coalesce("isDraft", false) or public.is_current_user_admin());
