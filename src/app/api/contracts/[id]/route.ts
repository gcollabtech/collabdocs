import { NextRequest, NextResponse } from 'next/server';
import { getContractById, saveDbContract, deleteDbContract } from '@/lib/db/contractRepo';
import { logAudit } from '@/lib/db/auditRepo';
import { Contract } from '@/types/contract';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const contract = await getContractById(id);

    if (!contract) {
      return NextResponse.json({ success: false, error: 'Contrato não encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, contract });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao buscar contrato';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const contract: Contract = { ...(body.contract || body), id };

    const updated = await saveDbContract(contract, body.documentPayload);

    await logAudit({
      acao: 'UPDATE_CONTRACT',
      entidade: 'contracts',
      entidadeId: id,
      detalhes: { titulo: updated.titulo, tipo: updated.tipo }
    });

    return NextResponse.json({ success: true, contract: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao atualizar contrato';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await getContractById(id);

    if (!existing) {
      return NextResponse.json({ success: false, error: 'Contrato não encontrado.' }, { status: 404 });
    }

    const success = await deleteDbContract(id);

    if (success) {
      await logAudit({
        acao: 'DELETE_CONTRACT',
        entidade: 'contracts',
        entidadeId: id,
        detalhes: { titulo: existing.titulo, tipo: existing.tipo }
      });
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ success: false, error: 'Falha ao remover contrato do banco.' }, { status: 500 });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao excluir contrato';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
