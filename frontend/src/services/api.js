import { supabase } from '../utils/supabase';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const frontendSupabaseProject = (() => {
  try { return new URL(supabaseUrl.trim()).hostname.split('.')[0]; }
  catch { return ''; }
})();
export const isSupabaseConfigured = Boolean(
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(supabaseUrl.trim())
  && supabaseKey.trim()
  && !/YOUR_|placeholder|missing-key/i.test(supabaseKey)
);

const developmentApiOrigin = import.meta.env.DEV && typeof window !== 'undefined'
  ? `${window.location.protocol}//${window.location.hostname}:4000`
  : '';
const configuredApiOrigin = (import.meta.env.VITE_API_URL || developmentApiOrigin).trim().replace(/\/$/, '');
export const API = configuredApiOrigin
  ? configuredApiOrigin.endsWith('/api') ? configuredApiOrigin : `${configuredApiOrigin}/api`
  : '';
export const isApiConfigured = Boolean(API);

export { supabase };

let apiHealthPromise;
async function verifyApiDatabase() {
  if (!apiHealthPromise) {
    apiHealthPromise = (async () => {
      let response;
      try {
        response = await fetch(`${API}/health`);
      } catch {
        if (import.meta.env.DEV && API === `${developmentApiOrigin}/api`) {
          throw new Error(`The local marketplace API at ${API} is not running. Start it with npm run dev:api and configure backend/.env.`);
        }
        throw new Error('Could not reach the marketplace API. Check the backend deployment, VITE_API_URL, and API CORS settings.');
      }
      const health = await response.json().catch(() => ({}));
      if (!response.ok || health.database === 'unavailable') {
        throw new Error('The marketplace API is reachable but cannot connect to its configured Supabase database.');
      }
      if (health.database === 'ok' && health.databaseProject && health.databaseProject !== frontendSupabaseProject) {
        throw new Error(`Frontend and API use different Supabase projects (${frontendSupabaseProject} vs ${health.databaseProject}). Align VITE_SUPABASE_URL with the API SUPABASE_URL.`);
      }
    })();
  }
  try {
    await apiHealthPromise;
  } catch (error) {
    apiHealthPromise = null;
    throw error;
  }
}

export async function api(path, options = {}) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the frontend deployment.');
  }
  if (!isApiConfigured) {
    throw new Error('The marketplace API is not configured. Set VITE_API_URL to the deployed backend URL.');
  }
  await verifyApiDatabase();

  const method = (options.method || 'GET').toUpperCase();
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error(`Could not read the sign-in session: ${sessionError.message}`);

  let response;
  try {
    response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
        ...(options.headers || {})
      }
    });
  } catch {
    if (import.meta.env.DEV && API === `${developmentApiOrigin}/api`) {
      throw new Error(`The local marketplace API at ${API} is not running. Start it with npm run dev:api and configure backend/.env.`);
    }
    throw new Error('Could not reach the marketplace API. Check the backend deployment, VITE_API_URL, and API CORS settings.');
  }

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const error = new Error(result.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  if (response.status === 204) return null;
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('The API returned a non-JSON response. Check that VITE_API_URL points to the backend deployment.');
  }
  return response.json();
}
