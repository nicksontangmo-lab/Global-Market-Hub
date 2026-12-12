# Deployment

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the frontend environment. Deploy the frontend as a Vite static build and set `VITE_API_URL` to the backend URL.
Deploy the Express API to Node 20+ hosting. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and exact `FRONTEND_ORIGIN` values in the backend environment. Keep the service role key server-side; never use it in a `VITE_` variable.
Apply database migrations `001` through `012` in order to the Supabase project. Configure Auth site and redirect URLs and an email provider. Verify signup/profile creation and that the public product query only returns rows permitted by RLS.
Configure CORS with exact frontend origins. Migration 002 creates the `product-images` Storage bucket and its policies; review those policies before production.
