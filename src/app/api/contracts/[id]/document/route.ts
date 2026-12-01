import { NextRequest, NextResponse } from 'next/server';
import { getContractDocument } from '@/lib/db/contractRepo';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const doc = await getContractDocument(id);

    if (!doc) {
      return NextResponse.json({ success: false, error: 'Documento não encontrado para este contrato.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, document: doc });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao obter documento';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
