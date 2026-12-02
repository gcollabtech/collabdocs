import { NextRequest, NextResponse } from 'next/server';
import { getAllContracts, saveDbContract, computeDbMetrics } from '@/lib/db/contractRepo';
import { getUserById } from '@/lib/db/userRepo';
import { filterContractsForUser } from '@/lib/accessControl';
import { logAudit } from '@/lib/db/auditRepo';
import { Contract } from '@/types/contract';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0'
};

export async function GET(req: NextRequest) {
  void req.headers.get('host');

  try {
    const userId = req.nextUrl.searchParams.get('userId') || undefined;
    const companyId = req.nextUrl.searchParams.get('companyId') || undefined;

    let contracts = await getAllContracts();

    if (userId) {
      const user = await getUserById(userId);
      if (user) {
        contracts = filterContractsForUser(user, contracts);
      }
    }

    if (companyId && companyId !== 'all') {
      if (companyId === 'unassigned') {
        contracts = contracts.filter(c => !c.companyId);
      } else {
        contracts = contracts.filter(c => c.companyId === companyId);
      }
    }

    const metrics = await computeDbMetrics();
    return NextResponse.json({ success: true, contracts, metrics }, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao listar contratos do banco';
    return NextResponse.json({ success: false, error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const contract: Contract = body.contract || body;
    const documentPayload = body.documentPayload;

    if (!contract || !contract.id || !contract.titulo) {
      return NextResponse.json(
        { success: false, error: 'Dados do contrato inválidos ou incompletos.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const saved = await saveDbContract(contract, documentPayload);

    await logAudit({
      acao: 'CREATE_CONTRACT',
      entidade: 'contracts',
      entidadeId: saved.id,
      detalhes: {
        titulo: saved.titulo,
        tipo: saved.tipo,
        status: saved.status,
        valorTotal: saved.valores?.valorTotal
      }
    });

    return NextResponse.json({ success: true, contract: saved }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao salvar contrato no banco de dados';
    return NextResponse.json({ success: false, error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
