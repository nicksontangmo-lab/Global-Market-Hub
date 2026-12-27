-- The public products policy can evaluate both sides of its OR expression
-- before filtering rows. Let anonymous callers execute this helper; without an
-- authenticated user ID it always returns false and exposes no profile data.
grant execute on function public.has_marketplace_permission(text) to anon, authenticated;
