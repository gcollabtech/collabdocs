import { NextRequest, NextResponse } from 'next/server';
import { getAllContracts, saveDbContract, computeDbMetrics } from '@/lib/db/contractRepo';
import { logAudit } from '@/lib/db/auditRepo';
import { Contract } from '@/types/contract';

export async function GET() {
  try {
    const contracts = await getAllContracts();
    const metrics = await computeDbMetrics();
    return NextResponse.json({ success: true, contracts, metrics });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao listar contratos do banco';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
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
        { status: 400 }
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

    return NextResponse.json({ success: true, contract: saved }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao salvar contrato no banco de dados';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
