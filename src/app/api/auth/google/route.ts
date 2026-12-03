import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { getUserByEmail } from '@/lib/db/userRepo';
import { logAudit } from '@/lib/db/auditRepo';
import { AuthSession } from '@/types/auth';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0'
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const accessToken = typeof body?.accessToken === 'string' ? body.accessToken.trim() : '';

    if (!accessToken) {
      return NextResponse.json(
        { success: false, error: 'Token de autenticação Google ausente.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      return NextResponse.json(
        {
          success: false,
          error: 'Supabase Auth não configurado no servidor. Verifique NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY.'
        },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    // Valida criptograficamente o JWT emitido pelo Supabase Auth (Google OAuth)
    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(accessToken);

    if (authError || !authData?.user?.email) {
      return NextResponse.json(
        {
          success: false,
          error: 'Não foi possível validar sua conta Google. Tente entrar novamente.'
        },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const googleEmail = authData.user.email.trim().toLowerCase();
    const dbUser = await getUserByEmail(googleEmail);

    if (!dbUser) {
      return NextResponse.json(
        {
          success: false,
          error: `A conta Google (${googleEmail}) não está cadastrada no CollabDocs. Solicite o cadastro deste e-mail ao Administrador.`
        },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    if (dbUser.status !== 'ativo') {
      return NextResponse.json(
        {
          success: false,
          error: 'Esta conta de usuário está desativada. Consulte o Administrador.'
        },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const session: AuthSession = {
      user: {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
        avatarInitials: dbUser.avatarInitials,
        status: dbUser.status,
        accessAllCompanies: dbUser.accessAllCompanies,
        allowedCompanyIds: dbUser.allowedCompanyIds,
        accessAllContractTypes: dbUser.accessAllContractTypes,
        allowedContractTypes: dbUser.allowedContractTypes,
        createdAt: dbUser.createdAt
      },
      token: `google_${dbUser.id}_${Date.now()}`,
      createdAt: now.toISOString(),
      expiresAt
    };

    await logAudit({
      userId: dbUser.id,
      userName: dbUser.name,
      userEmail: dbUser.email,
      acao: 'LOGIN_GOOGLE',
      entidade: 'auth',
      entidadeId: dbUser.id,
      detalhes: {
        role: dbUser.role,
        provider: 'google',
        supabaseAuthId: authData.user.id
      }
    });

    return NextResponse.json({ success: true, session }, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro interno ao processar login com Google';
    return NextResponse.json({ success: false, error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
