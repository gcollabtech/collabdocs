import { createClient, SupabaseClient } from '@supabase/supabase-js';

let browserClient: SupabaseClient | null = null;

function sanitizePublicEnv(value?: string): string {
  return (value || '').trim().replace(/^['"]|['"]$/g, '').trim();
}

export function getPublicSupabaseUrl(): string | null {
  const url = sanitizePublicEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!url || url.includes('seu-projeto')) return null;
  return url;
}

export function getPublicSupabaseKey(): string | null {
  const key =
    sanitizePublicEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
    sanitizePublicEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!key || key.includes('COLE_AQUI') || key.includes('sua_chave')) return null;
  return key;
}

export function isSupabaseBrowserConfigured(): boolean {
  return Boolean(getPublicSupabaseUrl() && getPublicSupabaseKey());
}

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (typeof window === 'undefined') return null;

  const url = getPublicSupabaseUrl();
  const key = getPublicSupabaseKey();
  if (!url || !key) return null;

  if (!browserClient) {
    browserClient = createClient(url, key, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true
      }
    });
  }

  return browserClient;
}
