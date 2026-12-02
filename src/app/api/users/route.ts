import { NextRequest, NextResponse } from 'next/server';
import { getAllUsers, createDbUser } from '@/lib/db/userRepo';
import { logAudit } from '@/lib/db/auditRepo';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0'
};

export async function GET(req: NextRequest) {
  // Garante avaliação dinâmica em cada requisição (compatível com cacheComponents)
  void req.headers.get('host');

  try {
    const users = await getAllUsers();
    const sanitized = users.map(({ passwordHash, ...rest }) => rest);
    return NextResponse.json({ success: true, users: sanitized }, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao listar usuários do banco';
    return NextResponse.json({ success: false, error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await createDbUser({
      name: body.name,
      email: body.email,
      role: body.role,
      password: body.password,
      status: body.status || 'ativo',
      accessAllCompanies: body.accessAllCompanies,
      allowedCompanyIds: body.allowedCompanyIds,
      accessAllContractTypes: body.accessAllContractTypes,
      allowedContractTypes: body.allowedContractTypes
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 400, headers: NO_STORE_HEADERS });
    }

    await logAudit({
      userName: body.name,
      userEmail: body.email,
      acao: 'CREATE_USER',
      entidade: 'users',
      entidadeId: result.user?.id,
      detalhes: {
        role: body.role,
        status: body.status,
        accessAllCompanies: result.user?.accessAllCompanies,
        allowedCompanyIds: result.user?.allowedCompanyIds,
        accessAllContractTypes: result.user?.accessAllContractTypes,
        allowedContractTypes: result.user?.allowedContractTypes
      }
    });

    return NextResponse.json(result, { status: 201, headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao criar usuário';
    return NextResponse.json({ success: false, error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
