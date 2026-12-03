import { createClient, SupabaseClient } from '@supabase/supabase-js';

let browserClient: SupabaseClient | null = null;
let cachedConfig: { url: string; publishableKey: string } | null = null;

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
    sanitizePublicEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY) ||
    sanitizePublicEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!key || key.includes('COLE_AQUI') || key.includes('sua_chave')) return null;
  return key;
}

function createOrReuseBrowserClient(url: string, key: string): SupabaseClient {
  if (browserClient) return browserClient;
  browserClient = createClient(url, key, {
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true
    }
  });
  return browserClient;
}

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (typeof window === 'undefined') return null;

  const url = cachedConfig?.url || getPublicSupabaseUrl();
  const key = cachedConfig?.publishableKey || getPublicSupabaseKey();
  if (!url || !key) return null;

  return createOrReuseBrowserClient(url, key);
}

/**
 * Obtém o cliente Supabase no browser usando variáveis públicas em build-time
 * ou consultando /api/auth/public-config em tempo de execução (resolve nomes alternativos
 * da integração Vercel+Supabase e variáveis adicionadas após o build).
 */
export async function getSupabaseBrowserClientAsync(): Promise<{
  client: SupabaseClient | null;
  missing: string[];
}> {
  if (typeof window === 'undefined') {
    return { client: null, missing: [] };
  }

  const syncClient = getSupabaseBrowserClient();
  if (syncClient) {
    return { client: syncClient, missing: [] };
  }

  try {
    const res = await fetch('/api/auth/public-config', { cache: 'no-store' });
    const data = await res.json();
    if (res.ok && data?.configured && data.url && data.publishableKey) {
      cachedConfig = { url: data.url, publishableKey: data.publishableKey };
      return {
        client: createOrReuseBrowserClient(data.url, data.publishableKey),
        missing: []
      };
    }
    return {
      client: null,
      missing: Array.isArray(data?.missing) ? data.missing : ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY']
    };
  } catch {
    return {
      client: null,
      missing: ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY']
    };
  }
}
