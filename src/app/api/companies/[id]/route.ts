import { NextRequest, NextResponse } from 'next/server';
import { getCompanyById, updateDbCompany, deleteDbCompany } from '@/lib/db/companyRepo';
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

    const result = await updateDbCompany(id, {
      cnpj: body.cnpj,
      razaoSocial: body.razaoSocial,
      nomeFantasia: body.nomeFantasia,
      endereco: body.endereco,
      tipoUnidade: body.tipoUnidade,
      status: body.status
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 400, headers: NO_STORE_HEADERS });
    }

    await logAudit({
      acao: 'UPDATE_COMPANY',
      entidade: 'companies',
      entidadeId: id,
      detalhes: {
        cnpj: result.company?.cnpj,
        razaoSocial: result.company?.razaoSocial,
        status: result.company?.status
      }
    });

    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao atualizar empresa/filial';
    return NextResponse.json({ success: false, error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  void req.headers.get('host');

  try {
    const { id } = await context.params;
    const existing = await getCompanyById(id);

    const result = await deleteDbCompany(id);
    if (!result.success) {
      return NextResponse.json(result, { status: 400, headers: NO_STORE_HEADERS });
    }

    await logAudit({
      acao: 'DELETE_COMPANY',
      entidade: 'companies',
      entidadeId: id,
      detalhes: { cnpj: existing?.cnpj, razaoSocial: existing?.razaoSocial }
    });

    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao excluir empresa/filial';
    return NextResponse.json({ success: false, error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
