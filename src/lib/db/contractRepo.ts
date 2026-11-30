import { getDatabase } from './index';
import { 
  Contract, 
  ContractType, 
  ContractStatus, 
  ContractAnomaly, 
  ContractParty, 
  ContractSigner, 
  ContractValue, 
  ContractDeadline,
  DashboardMetrics 
} from '@/types/contract';

interface ContractRow {
  id: string;
  titulo: string;
  numero_contrato: string | null;
  tipo: string;
  status: string;
  resumo: string | null;
  data_contrato: string;
  validade: string;
  valores_json: string;
  prazos_json: string;
  anomalias_json: string;
  dias_para_vencer: number | null;
  nome_arquivo_original: string | null;
  tamanho_arquivo: number | null;
  data_upload: string;
  texto_original: string | null;
  created_at: string;
  updated_at: string;
}

interface PartyRow {
  id: string;
  contract_id: string;
  nome: string;
  tipo_papel: string;
  documento: string;
  email: string | null;
  representante_legal: string | null;
}

interface SignerRow {
  id: string;
  contract_id: string;
  nome: string;
  documento: string;
  papel: string;
  tipo: string;
  assinado: number;
  data_assinatura: string | null;
}

export function getAllContracts(): Contract[] {
  const db = getDatabase();

  const contractsQuery = db.prepare('SELECT * FROM contracts ORDER BY updated_at DESC');
  const contractRows = contractsQuery.all() as unknown as ContractRow[];

  if (contractRows.length === 0) {
    return [];
  }

  const partiesQuery = db.prepare('SELECT * FROM contract_parties');
  const partyRows = partiesQuery.all() as unknown as PartyRow[];

  const signersQuery = db.prepare('SELECT * FROM contract_signers');
  const signerRows = signersQuery.all() as unknown as SignerRow[];

  // Mapear partes por contract_id
  const partiesMap = new Map<string, ContractParty[]>();
  for (const p of partyRows) {
    const list = partiesMap.get(p.contract_id) || [];
    list.push({
      id: p.id,
      nome: p.nome,
      tipoPapel: p.tipo_papel as ContractParty['tipoPapel'],
      documento: p.documento,
      email: p.email || undefined,
      representanteLegal: p.representante_legal || undefined
    });
    partiesMap.set(p.contract_id, list);
  }

  // Mapear assinantes e testemunhas por contract_id
  const signersMap = new Map<string, ContractSigner[]>();
  for (const s of signerRows) {
    const list = signersMap.get(s.contract_id) || [];
    list.push({
      id: s.id,
      nome: s.nome,
      documento: s.documento,
      papel: s.papel,
      tipo: s.tipo as 'assinante_legal' | 'testemunha',
      assinado: s.assinado === 1,
      dataAssinatura: s.data_assinatura || undefined
    });
    signersMap.set(s.contract_id, list);
  }

  return contractRows.map(row => {
    let valores: ContractValue = { moeda: 'BRL' };
    try { valores = JSON.parse(row.valores_json); } catch {}

    let prazos: ContractDeadline = {
      dataContrato: row.data_contrato,
      dataInicio: row.data_contrato,
      prazoDeterminado: false,
      renovacaoAutomatica: false
    };
    try { prazos = JSON.parse(row.prazos_json); } catch {}

    let anomalias: ContractAnomaly[] = [];
    try { anomalias = JSON.parse(row.anomalias_json); } catch {}

    const contract: Contract = {
      id: row.id,
      titulo: row.titulo,
      numeroContrato: row.numero_contrato || undefined,
      tipo: row.tipo as ContractType,
      status: row.status as ContractStatus,
      resumo: row.resumo || undefined,
      dataContrato: row.data_contrato,
      validade: row.validade,
      valores,
      prazos,
      partes: partiesMap.get(row.id) || [],
      assinantesETestemunhas: signersMap.get(row.id) || [],
      anomalias,
      diasParaVencer: row.dias_para_vencer !== null ? row.dias_para_vencer : undefined,
      nomeArquivoOriginal: row.nome_arquivo_original || undefined,
      tamanhoArquivo: row.tamanho_arquivo || undefined,
      dataUpload: row.data_upload,
      textoOriginal: row.texto_original || undefined
    };

    return contract;
  });
}

export function getContractById(id: string): Contract | null {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM contracts WHERE id = ?');
  const row = stmt.get(id) as unknown as ContractRow | undefined;
  if (!row) return null;

  const partiesQuery = db.prepare('SELECT * FROM contract_parties WHERE contract_id = ?');
  const partyRows = partiesQuery.all(id) as unknown as PartyRow[];

  const signersQuery = db.prepare('SELECT * FROM contract_signers WHERE contract_id = ?');
  const signerRows = signersQuery.all(id) as unknown as SignerRow[];

  let valores: ContractValue = { moeda: 'BRL' };
  try { valores = JSON.parse(row.valores_json); } catch {}

  let prazos: ContractDeadline = {
    dataContrato: row.data_contrato,
    dataInicio: row.data_contrato,
    prazoDeterminado: false,
    renovacaoAutomatica: false
  };
  try { prazos = JSON.parse(row.prazos_json); } catch {}

  let anomalias: ContractAnomaly[] = [];
  try { anomalias = JSON.parse(row.anomalias_json); } catch {}

  return {
    id: row.id,
    titulo: row.titulo,
    numeroContrato: row.numero_contrato || undefined,
    tipo: row.tipo as ContractType,
    status: row.status as ContractStatus,
    resumo: row.resumo || undefined,
    dataContrato: row.data_contrato,
    validade: row.validade,
    valores,
    prazos,
    partes: partyRows.map(p => ({
      id: p.id,
      nome: p.nome,
      tipoPapel: p.tipo_papel as ContractParty['tipoPapel'],
      documento: p.documento,
      email: p.email || undefined,
      representanteLegal: p.representante_legal || undefined
    })),
    assinantesETestemunhas: signerRows.map(s => ({
      id: s.id,
      nome: s.nome,
      documento: s.documento,
      papel: s.papel,
      tipo: s.tipo as 'assinante_legal' | 'testemunha',
      assinado: s.assinado === 1,
      dataAssinatura: s.data_assinatura || undefined
    })),
    anomalias,
    diasParaVencer: row.dias_para_vencer !== null ? row.dias_para_vencer : undefined,
    nomeArquivoOriginal: row.nome_arquivo_original || undefined,
    tamanhoArquivo: row.tamanho_arquivo || undefined,
    dataUpload: row.data_upload,
    textoOriginal: row.texto_original || undefined
  };
}

export function saveDbContract(
  contract: Contract,
  documentPayload?: { textoExtraido?: string; arquivoBase64?: string; mimetype?: string }
): Contract {
  const db = getDatabase();
  const now = new Date().toISOString();

  // Limpar partes e assinantes anteriores se for atualização
  const existing = getContractById(contract.id);
  if (existing) {
    db.prepare('DELETE FROM contract_parties WHERE contract_id = ?').run(contract.id);
    db.prepare('DELETE FROM contract_signers WHERE contract_id = ?').run(contract.id);
  }

  const upsertContract = db.prepare(`
    INSERT INTO contracts (
      id, titulo, numero_contrato, tipo, status, resumo, data_contrato, validade,
      valores_json, prazos_json, anomalias_json, dias_para_vencer,
      nome_arquivo_original, tamanho_arquivo, data_upload, texto_original, created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?
    )
    ON CONFLICT(id) DO UPDATE SET
      titulo = excluded.titulo,
      numero_contrato = excluded.numero_contrato,
      tipo = excluded.tipo,
      status = excluded.status,
      resumo = excluded.resumo,
      data_contrato = excluded.data_contrato,
      validade = excluded.validade,
      valores_json = excluded.valores_json,
      prazos_json = excluded.prazos_json,
      anomalias_json = excluded.anomalias_json,
      dias_para_vencer = excluded.dias_para_vencer,
      nome_arquivo_original = excluded.nome_arquivo_original,
      tamanho_arquivo = excluded.tamanho_arquivo,
      texto_original = excluded.texto_original,
      updated_at = excluded.updated_at
  `);

  upsertContract.run(
    contract.id,
    contract.titulo,
    contract.numeroContrato || null,
    contract.tipo,
    contract.status,
    contract.resumo || null,
    contract.dataContrato,
    contract.validade,
    JSON.stringify(contract.valores),
    JSON.stringify(contract.prazos),
    JSON.stringify(contract.anomalias || []),
    contract.diasParaVencer !== undefined ? contract.diasParaVencer : null,
    contract.nomeArquivoOriginal || null,
    contract.tamanhoArquivo || null,
    contract.dataUpload || now,
    contract.textoOriginal || null,
    contract.dataUpload || now,
    now
  );

  // Inserir partes
  if (contract.partes && contract.partes.length > 0) {
    const insertParty = db.prepare(`
      INSERT INTO contract_parties (id, contract_id, nome, tipo_papel, documento, email, representante_legal)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    let pIdx = 0;
    for (const p of contract.partes) {
      pIdx++;
      insertParty.run(
        p.id || `${contract.id}-p${pIdx}`,
        contract.id,
        p.nome,
        p.tipoPapel,
        p.documento,
        p.email || null,
        p.representanteLegal || null
      );
    }
  }

  // Inserir assinantes e testemunhas
  if (contract.assinantesETestemunhas && contract.assinantesETestemunhas.length > 0) {
    const insertSigner = db.prepare(`
      INSERT INTO contract_signers (id, contract_id, nome, documento, papel, tipo, assinado, data_assinatura)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let sIdx = 0;
    for (const s of contract.assinantesETestemunhas) {
      sIdx++;
      insertSigner.run(
        s.id || `${contract.id}-s${sIdx}`,
        contract.id,
        s.nome,
        s.documento,
        s.papel,
        s.tipo,
        s.assinado ? 1 : 0,
        s.dataAssinatura || null
      );
    }
  }

  // Documento físico / OCR
  if (documentPayload && contract.nomeArquivoOriginal) {
    const docId = `doc-${contract.id}`;
    const insertDoc = db.prepare(`
      INSERT INTO contract_documents (id, contract_id, nome_arquivo, tamanho_bytes, mimetype, texto_extraido, arquivo_base64, criado_em)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        nome_arquivo = excluded.nome_arquivo,
        tamanho_bytes = excluded.tamanho_bytes,
        texto_extraido = excluded.texto_extraido,
        arquivo_base64 = excluded.arquivo_base64
    `);

    insertDoc.run(
      docId,
      contract.id,
      contract.nomeArquivoOriginal,
      contract.tamanhoArquivo || 0,
      documentPayload.mimetype || 'application/octet-stream',
      documentPayload.textoExtraido || contract.textoOriginal || null,
      documentPayload.arquivoBase64 || null,
      now
    );
  }

  return getContractById(contract.id) || contract;
}

export function deleteDbContract(id: string): boolean {
  const db = getDatabase();
  const stmt = db.prepare('DELETE FROM contracts WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}

export function getContractDocument(contractId: string) {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM contract_documents WHERE contract_id = ?');
  return stmt.get(contractId);
}

export function computeDbMetrics(): DashboardMetrics {
  const contracts = getAllContracts();
  
  const totalContratos = contracts.length;
  const contratosVigentes = contracts.filter(c => c.status === 'vigente').length;
  const proximosVencimento30Dias = contracts.filter(c => c.status === 'proximo_vencimento').length;
  const contratosVencidos = contracts.filter(c => c.status === 'vencido').length;
  const contratosComAnomalias = contracts.filter(c => c.anomalias && c.anomalias.length > 0).length;

  const valorTotalMensal = contracts.reduce((acc, c) => {
    return acc + (c.valores?.valorMensal || 0);
  }, 0);

  const tipoCounts: Record<string, number> = {};
  for (const c of contracts) {
    tipoCounts[c.tipo] = (tipoCounts[c.tipo] || 0) + 1;
  }

  const distribuicaoPorTipo = Object.entries(tipoCounts).map(([tipo, count]) => {
    return {
      tipo: tipo as ContractType,
      label: tipo.replace(/_/g, ' ').toUpperCase(),
      count
    };
  });

  return {
    totalContratos,
    contratosVigentes,
    proximosVencimento30Dias,
    contratosVencidos,
    contratosComAnomalias,
    valorTotalMensal,
    distribuicaoPorTipo
  };
}
