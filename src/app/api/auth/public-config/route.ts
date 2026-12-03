import { NextRequest, NextResponse } from 'next/server';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0'
};

function sanitizeEnv(value?: string): string {
  return (value || '').trim().replace(/^['"]|['"]$/g, '').trim();
}

export async function GET(req: NextRequest) {
  void req.headers.get('host');

  const url =
    sanitizeEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) ||
    sanitizeEnv(process.env.SUPABASE_URL);

  const publishableKey =
    sanitizeEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
    sanitizeEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY) ||
    sanitizeEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    sanitizeEnv(process.env.SUPABASE_PUBLISHABLE_KEY) ||
    sanitizeEnv(process.env.SUPABASE_ANON_KEY);

  const validUrl = url && !url.includes('seu-projeto') ? url : null;
  const validKey =
    publishableKey &&
    !publishableKey.includes('COLE_AQUI') &&
    !publishableKey.includes('sua_chave')
      ? publishableKey
      : null;

  const missing: string[] = [];
  if (!validUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL');
  if (!validKey) missing.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (ou NEXT_PUBLIC_SUPABASE_ANON_KEY)');

  return NextResponse.json(
    {
      configured: Boolean(validUrl && validKey),
      url: validUrl,
      publishableKey: validKey,
      missing
    },
    { headers: NO_STORE_HEADERS }
  );
}
