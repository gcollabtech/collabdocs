import { getDatabase } from './index';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { Company, CompanyUnitType, formatCnpj, normalizeCnpjDigits } from '@/types/company';

interface CompanyRow {
  id: string;
  cnpj: string;
  razao_social: string;
  nome_fantasia: string | null;
  endereco: string;
  tipo_unidade: string;
  status: string;
  created_at: string;
  updated_at: string;
}

function mapCompanyRow(row: CompanyRow): Company {
  return {
    id: row.id,
    cnpj: row.cnpj,
    razaoSocial: row.razao_social,
    nomeFantasia: row.nome_fantasia || undefined,
    endereco: row.endereco,
    tipoUnidade: (row.tipo_unidade as CompanyUnitType) || 'filial',
    status: (row.status as 'ativo' | 'inativo') || 'ativo',
    createdAt: row.created_at ? row.created_at.split('T')[0] || row.created_at : '',
    updatedAt: row.updated_at ? row.updated_at.split('T')[0] || row.updated_at : undefined
  };
}

export async function getAllCompanies(): Promise<Company[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('companies')
      .select('id, cnpj, razao_social, nome_fantasia, endereco, tipo_unidade, status, created_at, updated_at')
      .order('tipo_unidade', { ascending: false })
      .order('razao_social', { ascending: true });

    if (error) {
      throw new Error(`Supabase getAllCompanies: ${error.message}`);
    }
    return ((data || []) as CompanyRow[]).map(mapCompanyRow);
  }

  const db = getDatabase();
  const rows = db.prepare(`
    SELECT id, cnpj, razao_social, nome_fantasia, endereco, tipo_unidade, status, created_at, updated_at
    FROM companies
    ORDER BY tipo_unidade DESC, razao_social ASC
  `).all() as unknown as CompanyRow[];

  return rows.map(mapCompanyRow);
}

export async function getCompanyById(id: string): Promise<Company | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('companies')
      .select('id, cnpj, razao_social, nome_fantasia, endereco, tipo_unidade, status, created_at, updated_at')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase getCompanyById: ${error.message}`);
    }
    return data ? mapCompanyRow(data as CompanyRow) : null;
  }

  const db = getDatabase();
  const row = db.prepare(`
    SELECT id, cnpj, razao_social, nome_fantasia, endereco, tipo_unidade, status, created_at, updated_at
    FROM companies
    WHERE id = ?
  `).get(id) as unknown as CompanyRow | undefined;

  return row ? mapCompanyRow(row) : null;
}

export async function getCompanyByCnpj(cnpj: string): Promise<Company | null> {
  const formatted = formatCnpj(cnpj);
  const digits = normalizeCnpjDigits(cnpj);
  if (!digits) return null;

  const all = await getAllCompanies();
  return all.find(c => normalizeCnpjDigits(c.cnpj) === digits || c.cnpj === formatted) || null;
}

export async function createDbCompany(data: {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia?: string;
  endereco: string;
  tipoUnidade?: CompanyUnitType;
  status?: 'ativo' | 'inativo';
}): Promise<{ success: boolean; company?: Company; error?: string }> {
  const digits = normalizeCnpjDigits(data.cnpj || '');
  if (digits.length !== 14) {
    return { success: false, error: 'Informe um CNPJ válido com 14 dígitos.' };
  }

  const formattedCnpj = formatCnpj(digits);
  const razaoSocial = (data.razaoSocial || '').trim();
  const nomeFantasia = (data.nomeFantasia || '').trim() || undefined;
  const endereco = (data.endereco || '').trim();
  const tipoUnidade: CompanyUnitType = data.tipoUnidade === 'matriz' ? 'matriz' : 'filial';
  const status: 'ativo' | 'inativo' = data.status === 'inativo' ? 'inativo' : 'ativo';

  if (!razaoSocial) {
    return { success: false, error: 'A Razão Social é obrigatória.' };
  }

  if (!endereco) {
    return { success: false, error: 'O Endereço da empresa/filial é obrigatório.' };
  }

  const existing = await getCompanyByCnpj(formattedCnpj);
  if (existing) {
    return { success: false, error: `Já existe uma empresa/filial cadastrada com o CNPJ ${formattedCnpj}.` };
  }

  const id = `emp-${Date.now()}`;
  const now = new Date().toISOString();

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from('companies').insert({
      id,
      cnpj: formattedCnpj,
      razao_social: razaoSocial,
      nome_fantasia: nomeFantasia || null,
      endereco,
      tipo_unidade: tipoUnidade,
      status,
      created_at: now,
      updated_at: now
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return {
      success: true,
      company: {
        id,
        cnpj: formattedCnpj,
        razaoSocial,
        nomeFantasia,
        endereco,
        tipoUnidade,
        status,
        createdAt: now.split('T')[0] || now
      }
    };
  }

  const db = getDatabase();
  try {
    db.prepare(`
      INSERT INTO companies (id, cnpj, razao_social, nome_fantasia, endereco, tipo_unidade, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, formattedCnpj, razaoSocial, nomeFantasia || null, endereco, tipoUnidade, status, now, now);

    return {
      success: true,
      company: {
        id,
        cnpj: formattedCnpj,
        razaoSocial,
        nomeFantasia,
        endereco,
        tipoUnidade,
        status,
        createdAt: now.split('T')[0] || now
      }
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao cadastrar empresa no banco';
    return { success: false, error: message };
  }
}

export async function updateDbCompany(
  companyId: string,
  data: {
    cnpj: string;
    razaoSocial: string;
    nomeFantasia?: string;
    endereco: string;
    tipoUnidade?: CompanyUnitType;
    status?: 'ativo' | 'inativo';
  }
): Promise<{ success: boolean; company?: Company; error?: string }> {
  const existing = await getCompanyById(companyId);
  if (!existing) {
    return { success: false, error: 'Empresa/filial não encontrada.' };
  }

  const digits = normalizeCnpjDigits(data.cnpj || '');
  if (digits.length !== 14) {
    return { success: false, error: 'Informe um CNPJ válido com 14 dígitos.' };
  }

  const formattedCnpj = formatCnpj(digits);
  const cnpjOwner = await getCompanyByCnpj(formattedCnpj);
  if (cnpjOwner && cnpjOwner.id !== companyId) {
    return { success: false, error: `O CNPJ ${formattedCnpj} já pertence a outra empresa/filial.` };
  }

  const razaoSocial = (data.razaoSocial || '').trim();
  const nomeFantasia = (data.nomeFantasia || '').trim() || undefined;
  const endereco = (data.endereco || '').trim();
  const tipoUnidade: CompanyUnitType = data.tipoUnidade || existing.tipoUnidade;
  const status: 'ativo' | 'inativo' = data.status || existing.status;

  if (!razaoSocial) {
    return { success: false, error: 'A Razão Social é obrigatória.' };
  }
  if (!endereco) {
    return { success: false, error: 'O Endereço é obrigatório.' };
  }

  const now = new Date().toISOString();
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase
      .from('companies')
      .update({
        cnpj: formattedCnpj,
        razao_social: razaoSocial,
        nome_fantasia: nomeFantasia || null,
        endereco,
        tipo_unidade: tipoUnidade,
        status,
        updated_at: now
      })
      .eq('id', companyId);

    if (error) {
      return { success: false, error: error.message };
    }

    return {
      success: true,
      company: {
        id: companyId,
        cnpj: formattedCnpj,
        razaoSocial,
        nomeFantasia,
        endereco,
        tipoUnidade,
        status,
        createdAt: existing.createdAt,
        updatedAt: now.split('T')[0] || now
      }
    };
  }

  const db = getDatabase();
  try {
    db.prepare(`
      UPDATE companies
      SET cnpj = ?, razao_social = ?, nome_fantasia = ?, endereco = ?, tipo_unidade = ?, status = ?, updated_at = ?
      WHERE id = ?
    `).run(formattedCnpj, razaoSocial, nomeFantasia || null, endereco, tipoUnidade, status, now, companyId);

    return {
      success: true,
      company: {
        id: companyId,
        cnpj: formattedCnpj,
        razaoSocial,
        nomeFantasia,
        endereco,
        tipoUnidade,
        status,
        createdAt: existing.createdAt,
        updatedAt: now.split('T')[0] || now
      }
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao atualizar empresa no banco';
    return { success: false, error: message };
  }
}

export async function deleteDbCompany(companyId: string): Promise<{ success: boolean; error?: string }> {
  const existing = await getCompanyById(companyId);
  if (!existing) {
    return { success: false, error: 'Empresa/filial não encontrada.' };
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from('companies').delete().eq('id', companyId);
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  }

  const db = getDatabase();
  try {
    db.prepare('DELETE FROM companies WHERE id = ?').run(companyId);
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao remover empresa do banco';
    return { success: false, error: message };
  }
}
