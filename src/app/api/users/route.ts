import { NextRequest, NextResponse } from 'next/server';
import { getAllUsers, createDbUser } from '@/lib/db/userRepo';
import { logAudit } from '@/lib/db/auditRepo';

export async function GET() {
  try {
    const users = getAllUsers();
    // Remover passwordHash dos dados retornados para a UI
    const sanitized = users.map(({ passwordHash, ...rest }) => rest);
    return NextResponse.json({ success: true, users: sanitized });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao listar usuários do banco';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = createDbUser({
      name: body.name,
      email: body.email,
      role: body.role,
      password: body.password,
      status: body.status || 'ativo'
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    logAudit({
      userName: body.name,
      userEmail: body.email,
      acao: 'CREATE_USER',
      entidade: 'users',
      entidadeId: result.user?.id,
      detalhes: { role: body.role, status: body.status }
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao criar usuário';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
