import { NextRequest, NextResponse } from 'next/server';
import { getAllCompanies, createDbCompany } from '@/lib/db/companyRepo';
import { logAudit } from '@/lib/db/auditRepo';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0'
};

export async function GET(req: NextRequest) {
  void req.headers.get('host');

  try {
    const companies = await getAllCompanies();
    return NextResponse.json({ success: true, companies }, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao listar empresas/filiais do banco';
    return NextResponse.json({ success: false, error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await createDbCompany({
      cnpj: body.cnpj,
      razaoSocial: body.razaoSocial,
      nomeFantasia: body.nomeFantasia,
      endereco: body.endereco,
      tipoUnidade: body.tipoUnidade || 'filial',
      status: body.status || 'ativo'
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 400, headers: NO_STORE_HEADERS });
    }

    await logAudit({
      acao: 'CREATE_COMPANY',
      entidade: 'companies',
      entidadeId: result.company?.id,
      detalhes: {
        cnpj: result.company?.cnpj,
        razaoSocial: result.company?.razaoSocial,
        tipoUnidade: result.company?.tipoUnidade
      }
    });

    return NextResponse.json(result, { status: 201, headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao cadastrar empresa/filial';
    return NextResponse.json({ success: false, error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
