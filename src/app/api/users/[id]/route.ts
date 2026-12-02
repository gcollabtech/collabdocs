import { NextRequest, NextResponse } from 'next/server';
import { updateDbUser, deleteDbUser, getUserById } from '@/lib/db/userRepo';
import { logAudit } from '@/lib/db/auditRepo';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0'
};

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const result = await updateDbUser(id, {
      name: body.name,
      email: body.email,
      role: body.role,
      password: body.password,
      status: body.status
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 400, headers: NO_STORE_HEADERS });
    }

    await logAudit({
      userName: body.name,
      userEmail: body.email,
      acao: 'UPDATE_USER',
      entidade: 'users',
      entidadeId: id,
      detalhes: { role: body.role, status: body.status }
    });

    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao atualizar usuário';
    return NextResponse.json({ success: false, error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const currentLoggedUserId = req.nextUrl.searchParams.get('currentUserId') || undefined;

    const userToDelete = await getUserById(id);
    const result = await deleteDbUser(id, currentLoggedUserId);

    if (!result.success) {
      return NextResponse.json(result, { status: 400, headers: NO_STORE_HEADERS });
    }

    await logAudit({
      userName: userToDelete?.name,
      userEmail: userToDelete?.email,
      acao: 'DELETE_USER',
      entidade: 'users',
      entidadeId: id
    });

    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao excluir usuário';
    return NextResponse.json({ success: false, error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
