import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseAdminInstance: SupabaseClient | null = null;
let cachedKeySignature: string | null = null;

function sanitizeEnvValue(value?: string): string {
  return (value || '').trim().replace(/^['"]|['"]$/g, '').trim();
}

function getSupabaseServerKey(): string | null {
  const secretKey =
    sanitizeEnvValue(process.env.SUPABASE_SECRET_KEY) ||
    sanitizeEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY) ||
    sanitizeEnvValue(process.env.SUPABASE_SERVICE_KEY);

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
    sanitizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL) ||
    sanitizeEnvValue(process.env.SUPABASE_URL);
  if (!url || url.includes('seu-projeto')) {
    return null;
  }
  return url;
}

export function isServerlessProduction(): boolean {
  return Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

export function getMissingSupabaseVars(): string[] {
  const missing: string[] = [];
  if (!getSupabaseUrl()) {
    missing.push('NEXT_PUBLIC_SUPABASE_URL');
  }
  if (!getSupabaseServerKey()) {
    missing.push('SUPABASE_SECRET_KEY (ou SUPABASE_SERVICE_ROLE_KEY)');
  }
  return missing;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseServerKey());
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const key = getSupabaseServerKey();

  if (!url || !key) {
    if (isServerlessProduction()) {
      const missing = getMissingSupabaseVars().join(', ');
      throw new Error(
        `Supabase não configurado neste ambiente (Vercel). Adicione nas Environment Variables da Vercel e faça Redeploy: ${missing}`
      );
    }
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
