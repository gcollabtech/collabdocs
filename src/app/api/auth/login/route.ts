import { NextRequest, NextResponse } from 'next/server';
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
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'E-mail e senha são obrigatórios.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await getUserByEmail(cleanEmail);

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Credenciais inválidas. Usuário não encontrado.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    if (user.status !== 'ativo') {
      return NextResponse.json(
        { success: false, error: 'Esta conta de usuário está desativada. Consulte o Administrador.' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    if (user.passwordHash !== String(password).trim()) {
      return NextResponse.json(
        { success: false, error: 'Senha incorreta. Verifique suas credenciais.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const now = new Date();
    const days = body.rememberMe ? 30 : 1;
    const expiresAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();

    const session: AuthSession = {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarInitials: user.avatarInitials,
        status: user.status,
        accessAllCompanies: user.accessAllCompanies,
        allowedCompanyIds: user.allowedCompanyIds,
        accessAllContractTypes: user.accessAllContractTypes,
        allowedContractTypes: user.allowedContractTypes,
        createdAt: user.createdAt
      },
      token: `tok_${user.id}_${Date.now()}`,
      createdAt: now.toISOString(),
      expiresAt
    };

    await logAudit({
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      acao: 'LOGIN',
      entidade: 'auth',
      entidadeId: user.id,
      detalhes: { role: user.role }
    });

    return NextResponse.json({ success: true, session }, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro interno ao processar login';
    return NextResponse.json({ success: false, error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
