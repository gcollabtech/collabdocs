import { getDatabase } from './index';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { 
  Contract, 
  ContractType, 
  ContractStatus, 
  ContractAnomaly, 
  ContractParty, 
  ContractSigner, 
  ContractTopic,
  ContractValue, 
  ContractDeadline,
  DashboardMetrics 
} from '@/types/contract';

interface ContractRow {
  id: string;
  company_id?: string | null;
  titulo: string;
  numero_contrato: string | null;
  tipo: string;
  status: string;
  resumo: string | null;
  data_contrato: string;
  validade: string;
  valores_json: string | ContractValue;
  prazos_json: string | ContractDeadline;
  anomalias_json: string | ContractAnomaly[];
  topicos_json?: string | ContractTopic[] | null;
  dias_para_vencer: number | null;
  nome_arquivo_original: string | null;
  tamanho_arquivo: number | null;
  data_upload: string;
  texto_original: string | null;
  created_at: string;
  updated_at: string;
}

interface CompanyLookupRow {
  id: string;
  razao_social: string;
  nome_fantasia: string | null;
  cnpj: string;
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
  assinado: number | boolean;
  data_assinatura: string | null;
}

function parseJsonField<T>(value: string | T, fallback: T): T {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value ?? fallback;
}

function mapContractRow(
  row: ContractRow,
  partes: ContractParty[],
  assinantesETestemunhas: ContractSigner[],
  company?: CompanyLookupRow
): Contract {
  const valores = parseJsonField<ContractValue>(row.valores_json, { moeda: 'BRL' });
  const prazos = parseJsonField<ContractDeadline>(row.prazos_json, {
    dataContrato: row.data_contrato,
    dataInicio: row.data_contrato,
    prazoDeterminado: false,
    renovacaoAutomatica: false
  });
  const anomalias = parseJsonField<ContractAnomaly[]>(row.anomalias_json, []);
  const topicos = parseJsonField<ContractTopic[]>(row.topicos_json || [], []);

  const companyName = company
    ? (company.nome_fantasia ? `${company.nome_fantasia} — ${company.razao_social}` : company.razao_social)
    : undefined;

  return {
    id: row.id,
    companyId: row.company_id || undefined,
    companyName,
    companyCnpj: company?.cnpj,
    titulo: row.titulo,
    numeroContrato: row.numero_contrato || undefined,
    tipo: row.tipo as ContractType,
    status: row.status as ContractStatus,
    resumo: row.resumo || undefined,
    dataContrato: row.data_contrato,
    validade: row.validade,
    valores,
    prazos,
    partes,
    assinantesETestemunhas,
    topicos: topicos.length > 0 ? topicos : undefined,
    anomalias,
    diasParaVencer: row.dias_para_vencer !== null ? row.dias_para_vencer : undefined,
    nomeArquivoOriginal: row.nome_arquivo_original || undefined,
    tamanhoArquivo: row.tamanho_arquivo || undefined,
    dataUpload: row.data_upload,
    textoOriginal: row.texto_original || undefined
  };
}

function mapPartyRow(p: PartyRow): ContractParty {
  return {
    id: p.id,
    nome: p.nome,
    tipoPapel: p.tipo_papel as ContractParty['tipoPapel'],
    documento: p.documento,
    email: p.email || undefined,
    representanteLegal: p.representante_legal || undefined
  };
}

function mapSignerRow(s: SignerRow): ContractSigner {
  return {
    id: s.id,
    nome: s.nome,
    documento: s.documento,
    papel: s.papel,
    tipo: s.tipo as 'assinante_legal' | 'testemunha',
    assinado: Boolean(s.assinado),
    dataAssinatura: s.data_assinatura || undefined
  };
}

export async function getAllContracts(): Promise<Contract[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const [contractsRes, partiesRes, signersRes, companiesRes] = await Promise.all([
      supabase.from('contracts').select('*').order('updated_at', { ascending: false }),
      supabase.from('contract_parties').select('*'),
      supabase.from('contract_signers').select('*'),
      supabase.from('companies').select('id, razao_social, nome_fantasia, cnpj')
    ]);

    if (contractsRes.error) throw new Error(`Supabase contracts: ${contractsRes.error.message}`);
    if (partiesRes.error) throw new Error(`Supabase parties: ${partiesRes.error.message}`);
    if (signersRes.error) throw new Error(`Supabase signers: ${signersRes.error.message}`);

    const contractRows = (contractsRes.data || []) as ContractRow[];
    if (contractRows.length === 0) return [];

    const companiesMap = new Map<string, CompanyLookupRow>();
    for (const c of (companiesRes.data || []) as CompanyLookupRow[]) {
      companiesMap.set(c.id, c);
    }

    const partiesMap = new Map<string, ContractParty[]>();
    for (const p of (partiesRes.data || []) as PartyRow[]) {
      const list = partiesMap.get(p.contract_id) || [];
      list.push(mapPartyRow(p));
      partiesMap.set(p.contract_id, list);
    }

    const signersMap = new Map<string, ContractSigner[]>();
    for (const s of (signersRes.data || []) as SignerRow[]) {
      const list = signersMap.get(s.contract_id) || [];
      list.push(mapSignerRow(s));
      signersMap.set(s.contract_id, list);
    }

    return contractRows.map(row =>
      mapContractRow(
        row,
        partiesMap.get(row.id) || [],
        signersMap.get(row.id) || [],
        row.company_id ? companiesMap.get(row.company_id) : undefined
      )
    );
  }

  const db = getDatabase();
  const contractRows = db.prepare('SELECT * FROM contracts ORDER BY updated_at DESC').all() as unknown as ContractRow[];
  if (contractRows.length === 0) return [];

  const partyRows = db.prepare('SELECT * FROM contract_parties').all() as unknown as PartyRow[];
  const signerRows = db.prepare('SELECT * FROM contract_signers').all() as unknown as SignerRow[];
  const companyRows = db.prepare('SELECT id, razao_social, nome_fantasia, cnpj FROM companies').all() as unknown as CompanyLookupRow[];

  const companiesMap = new Map<string, CompanyLookupRow>();
  for (const c of companyRows) {
    companiesMap.set(c.id, c);
  }

  const partiesMap = new Map<string, ContractParty[]>();
  for (const p of partyRows) {
    const list = partiesMap.get(p.contract_id) || [];
    list.push(mapPartyRow(p));
    partiesMap.set(p.contract_id, list);
  }

  const signersMap = new Map<string, ContractSigner[]>();
  for (const s of signerRows) {
    const list = signersMap.get(s.contract_id) || [];
    list.push(mapSignerRow(s));
    signersMap.set(s.contract_id, list);
  }

  return contractRows.map(row =>
    mapContractRow(
      row,
      partiesMap.get(row.id) || [],
      signersMap.get(row.id) || [],
      row.company_id ? companiesMap.get(row.company_id) : undefined
    )
  );
}

export async function getContractById(id: string): Promise<Contract | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const [contractRes, partiesRes, signersRes] = await Promise.all([
      supabase.from('contracts').select('*').eq('id', id).maybeSingle(),
      supabase.from('contract_parties').select('*').eq('contract_id', id),
      supabase.from('contract_signers').select('*').eq('contract_id', id)
    ]);

    if (contractRes.error) throw new Error(`Supabase contract: ${contractRes.error.message}`);
    if (!contractRes.data) return null;

    const row = contractRes.data as ContractRow;
    let company: CompanyLookupRow | undefined;
    if (row.company_id) {
      const { data: compData } = await supabase
        .from('companies')
        .select('id, razao_social, nome_fantasia, cnpj')
        .eq('id', row.company_id)
        .maybeSingle();
      if (compData) company = compData as CompanyLookupRow;
    }

    const partes = ((partiesRes.data || []) as PartyRow[]).map(mapPartyRow);
    const signers = ((signersRes.data || []) as SignerRow[]).map(mapSignerRow);

    return mapContractRow(row, partes, signers, company);
  }

  const db = getDatabase();
  const row = db.prepare('SELECT * FROM contracts WHERE id = ?').get(id) as unknown as ContractRow | undefined;
  if (!row) return null;

  const partyRows = db.prepare('SELECT * FROM contract_parties WHERE contract_id = ?').all(id) as unknown as PartyRow[];
  const signerRows = db.prepare('SELECT * FROM contract_signers WHERE contract_id = ?').all(id) as unknown as SignerRow[];
  const company = row.company_id
    ? (db.prepare('SELECT id, razao_social, nome_fantasia, cnpj FROM companies WHERE id = ?').get(row.company_id) as unknown as CompanyLookupRow | undefined)
    : undefined;

  return mapContractRow(row, partyRows.map(mapPartyRow), signerRows.map(mapSignerRow), company);
}

export async function saveDbContract(
  contract: Contract,
  documentPayload?: { textoExtraido?: string; arquivoBase64?: string; mimetype?: string }
): Promise<Contract> {
  const now = new Date().toISOString();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { error: upsertErr } = await supabase.from('contracts').upsert(
      {
        id: contract.id,
        company_id: contract.companyId || null,
        titulo: contract.titulo,
        numero_contrato: contract.numeroContrato || null,
        tipo: contract.tipo,
        status: contract.status,
        resumo: contract.resumo || null,
        data_contrato: contract.dataContrato,
        validade: contract.validade,
        valores_json: contract.valores,
        prazos_json: contract.prazos,
        anomalias_json: contract.anomalias || [],
        topicos_json: contract.topicos || [],
        dias_para_vencer: contract.diasParaVencer !== undefined ? contract.diasParaVencer : null,
        nome_arquivo_original: contract.nomeArquivoOriginal || null,
        tamanho_arquivo: contract.tamanhoArquivo || null,
        data_upload: contract.dataUpload || now,
        texto_original: contract.textoOriginal || null,
        updated_at: now
      },
      { onConflict: 'id' }
    );

    if (upsertErr) {
      throw new Error(`Supabase upsert contract: ${upsertErr.message}`);
    }

    // Substituir partes
    await supabase.from('contract_parties').delete().eq('contract_id', contract.id);
    if (contract.partes && contract.partes.length > 0) {
      const partyRecords = contract.partes.map((p, idx) => ({
        id: p.id || `${contract.id}-p${idx + 1}`,
        contract_id: contract.id,
        nome: p.nome,
        tipo_papel: p.tipoPapel,
        documento: p.documento,
        email: p.email || null,
        representante_legal: p.representanteLegal || null
      }));
      const { error: pErr } = await supabase.from('contract_parties').insert(partyRecords);
      if (pErr) throw new Error(`Supabase insert parties: ${pErr.message}`);
    }

    // Substituir assinantes e testemunhas
    await supabase.from('contract_signers').delete().eq('contract_id', contract.id);
    if (contract.assinantesETestemunhas && contract.assinantesETestemunhas.length > 0) {
      const signerRecords = contract.assinantesETestemunhas.map((s, idx) => ({
        id: s.id || `${contract.id}-s${idx + 1}`,
        contract_id: contract.id,
        nome: s.nome,
        documento: s.documento,
        papel: s.papel,
        tipo: s.tipo,
        assinado: Boolean(s.assinado),
        data_assinatura: s.dataAssinatura || null
      }));
      const { error: sErr } = await supabase.from('contract_signers').insert(signerRecords);
      if (sErr) throw new Error(`Supabase insert signers: ${sErr.message}`);
    }

    // Salvar documento físico no bucket privado 'contract-files' + tabela contract_documents
    if (documentPayload && contract.nomeArquivoOriginal) {
      let storagePath: string | null = null;
      if (documentPayload.arquivoBase64) {
        try {
          const buffer = Buffer.from(documentPayload.arquivoBase64, 'base64');
          const safeFileName = contract.nomeArquivoOriginal.replace(/[^a-zA-Z0-9._-]/g, '_');
          const targetPath = `${contract.id}/${safeFileName}`;
          const { error: uploadErr } = await supabase.storage
            .from('contract-files')
            .upload(targetPath, buffer, {
              contentType: documentPayload.mimetype || 'application/octet-stream',
              upsert: true
            });
          if (!uploadErr) {
            storagePath = targetPath;
          }
        } catch (err) {
          console.warn('Falha ao subir arquivo no Supabase Storage:', err);
        }
      }

      const { error: dErr } = await supabase.from('contract_documents').upsert(
        {
          id: `doc-${contract.id}`,
          contract_id: contract.id,
          nome_arquivo: contract.nomeArquivoOriginal,
          tamanho_bytes: contract.tamanhoArquivo || 0,
          mimetype: documentPayload.mimetype || 'application/octet-stream',
          storage_path: storagePath,
          texto_extraido: documentPayload.textoExtraido || contract.textoOriginal || null,
          arquivo_base64: storagePath ? null : documentPayload.arquivoBase64 || null,
          criado_em: now
        },
        { onConflict: 'id' }
      );
      if (dErr) console.warn('Aviso ao salvar metadados de documento:', dErr.message);
    }

    return (await getContractById(contract.id)) || contract;
  }

  // Fallback SQLite local
  const db = getDatabase();
  const existing = await getContractById(contract.id);
  if (existing) {
    db.prepare('DELETE FROM contract_parties WHERE contract_id = ?').run(contract.id);
    db.prepare('DELETE FROM contract_signers WHERE contract_id = ?').run(contract.id);
  }

  const upsertContract = db.prepare(`
    INSERT INTO contracts (
      id, company_id, titulo, numero_contrato, tipo, status, resumo, data_contrato, validade,
      valores_json, prazos_json, anomalias_json, topicos_json, dias_para_vencer,
      nome_arquivo_original, tamanho_arquivo, data_upload, texto_original, created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?
    )
    ON CONFLICT(id) DO UPDATE SET
      company_id = excluded.company_id,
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
      topicos_json = excluded.topicos_json,
      dias_para_vencer = excluded.dias_para_vencer,
      nome_arquivo_original = excluded.nome_arquivo_original,
      tamanho_arquivo = excluded.tamanho_arquivo,
      texto_original = excluded.texto_original,
      updated_at = excluded.updated_at
  `);

  upsertContract.run(
    contract.id,
    contract.companyId || null,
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
    JSON.stringify(contract.topicos || []),
    contract.diasParaVencer !== undefined ? contract.diasParaVencer : null,
    contract.nomeArquivoOriginal || null,
    contract.tamanhoArquivo || null,
    contract.dataUpload || now,
    contract.textoOriginal || null,
    contract.dataUpload || now,
    now
  );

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

  return (await getContractById(contract.id)) || contract;
}

export async function deleteDbContract(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from('contracts').delete().eq('id', id);
    if (error) {
      throw new Error(`Supabase delete contract: ${error.message}`);
    }
    return true;
  }

  const db = getDatabase();
  const stmt = db.prepare('DELETE FROM contracts WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}

export async function getContractDocument(contractId: string) {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('contract_documents')
      .select('*')
      .eq('contract_id', contractId)
      .maybeSingle();

    if (error) throw new Error(`Supabase document: ${error.message}`);
    return data;
  }

  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM contract_documents WHERE contract_id = ?');
  return stmt.get(contractId);
}

export async function computeDbMetrics(): Promise<DashboardMetrics> {
  const contracts = await getAllContracts();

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

  const distribuicaoPorTipo = Object.entries(tipoCounts).map(([tipo, count]) => ({
    tipo: tipo as ContractType,
    label: tipo.replace(/_/g, ' ').toUpperCase(),
    count
  }));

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
