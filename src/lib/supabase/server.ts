import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseAdminInstance: SupabaseClient | null = null;
let cachedKeySignature: string | null = null;

function getSupabaseServerKey(): string | null {
  const secretKey =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    '';

  if (
    !secretKey ||
    secretKey.includes('COLE_AQUI') ||
    secretKey.includes('sua_chave')
  ) {
    return null;
  }

  return secretKey;
}

export function getSupabaseUrl(): string | null {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.SUPABASE_URL?.trim() ||
    '';
  if (!url || url.includes('seu-projeto')) {
    return null;
  }
  return url;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseServerKey());
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const key = getSupabaseServerKey();

  if (!url || !key) {
    return null;
  }

  const signature = `${url}:${key.slice(0, 12)}`;
  if (supabaseAdminInstance && cachedKeySignature === signature) {
    return supabaseAdminInstance;
  }

  supabaseAdminInstance = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
  cachedKeySignature = signature;

  return supabaseAdminInstance;
}
