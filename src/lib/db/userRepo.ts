import { getDatabase } from './index';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { User, UserRecord, UserRole } from '@/types/auth';
import { ContractType } from '@/types/contract';

interface SupabaseUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_initials: string;
  status: string;
  password_hash: string;
  access_all_companies?: boolean | number | null;
  allowed_company_ids?: string[] | string | null;
  access_all_contract_types?: boolean | number | null;
  allowed_contract_types?: string[] | string | null;
  created_at: string;
}

function parseStringArray(value: string[] | string | null | undefined): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
      }
    } catch {
      return [];
    }
  }
  return [];
}

function parseBoolDefaultTrue(value: boolean | number | null | undefined): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'boolean') return value;
  return value !== 0;
}

function mapUserRow(row: SupabaseUserRow): UserRecord {
  const isAdmin = row.role === 'Administrador' || row.email.toLowerCase() === 'admin@collab.com.br';
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role as UserRole,
    avatarInitials: row.avatar_initials,
    status: (row.status as 'ativo' | 'inativo') || 'ativo',
    passwordHash: row.password_hash,
    accessAllCompanies: isAdmin ? true : parseBoolDefaultTrue(row.access_all_companies),
    allowedCompanyIds: isAdmin ? [] : parseStringArray(row.allowed_company_ids),
    accessAllContractTypes: isAdmin ? true : parseBoolDefaultTrue(row.access_all_contract_types),
    allowedContractTypes: isAdmin ? [] : (parseStringArray(row.allowed_contract_types) as ContractType[]),
    createdAt: row.created_at ? row.created_at.split('T')[0] || row.created_at : ''
  };
}

export function generateInitials(name: string): string {
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1 && parts[0]) return parts[0].slice(0, 2).toUpperCase();
  const first = parts[0] ? parts[0][0] : '';
  const last = parts[parts.length - 1] ? parts[parts.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
}

const USER_SELECT_COLUMNS =
  'id, name, email, role, avatar_initials, status, password_hash, access_all_companies, allowed_company_ids, access_all_contract_types, allowed_contract_types, created_at';

export async function getAllUsers(): Promise<UserRecord[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('users')
      .select(USER_SELECT_COLUMNS)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Supabase getAllUsers: ${error.message}`);
    }
    return ((data || []) as SupabaseUserRow[]).map(mapUserRow);
  }

  const db = getDatabase();
  const rows = db.prepare(`
    SELECT ${USER_SELECT_COLUMNS}
    FROM users
    ORDER BY created_at DESC
  `).all() as unknown as SupabaseUserRow[];
  return rows.map(mapUserRow);
}

export async function getUserById(id: string): Promise<UserRecord | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('users')
      .select(USER_SELECT_COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase getUserById: ${error.message}`);
    }
    return data ? mapUserRow(data as SupabaseUserRow) : null;
  }

  const db = getDatabase();
  const row = db.prepare(`
    SELECT ${USER_SELECT_COLUMNS}
    FROM users
    WHERE id = ?
  `).get(id) as unknown as SupabaseUserRow | undefined;
  return row ? mapUserRow(row) : null;
}

export async function getUserByEmail(email: string): Promise<UserRecord | null> {
  const cleanEmail = email.trim().toLowerCase();
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('users')
      .select(USER_SELECT_COLUMNS)
      .eq('email', cleanEmail)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase getUserByEmail: ${error.message}`);
    }
    return data ? mapUserRow(data as SupabaseUserRow) : null;
  }

  const db = getDatabase();
  const row = db.prepare(`
    SELECT ${USER_SELECT_COLUMNS}
    FROM users
    WHERE LOWER(email) = LOWER(?)
  `).get(cleanEmail) as unknown as SupabaseUserRow | undefined;
  return row ? mapUserRow(row) : null;
}

export async function createDbUser(data: {
  name: string;
  email: string;
  role: UserRole;
  password: string;
  status?: 'ativo' | 'inativo';
  accessAllCompanies?: boolean;
  allowedCompanyIds?: string[];
  accessAllContractTypes?: boolean;
  allowedContractTypes?: ContractType[];
}): Promise<{ success: boolean; user?: User; error?: string }> {
  const cleanEmail = data.email.trim().toLowerCase();

  const existing = await getUserByEmail(cleanEmail);
  if (existing) {
    return { success: false, error: 'Já existe um usuário cadastrado com este e-mail.' };
  }

  if (!data.name.trim()) {
    return { success: false, error: 'O nome completo é obrigatório.' };
  }

  const cleanPassword = data.password ? data.password.trim() : '';
  if (!cleanPassword || cleanPassword.length < 4) {
    return { success: false, error: 'A senha deve conter no mínimo 4 caracteres.' };
  }

  const id = `usr-${Date.now()}`;
  const avatarInitials = generateInitials(data.name);
  const status = data.status || 'ativo';
  const now = new Date().toISOString();

  const isAdmin = data.role === 'Administrador' || cleanEmail === 'admin@collab.com.br';
  const accessAllCompanies = isAdmin ? true : data.accessAllCompanies !== false;
  const allowedCompanyIds = accessAllCompanies ? [] : Array.from(new Set(data.allowedCompanyIds || []));
  const accessAllContractTypes = isAdmin ? true : data.accessAllContractTypes !== false;
  const allowedContractTypes = accessAllContractTypes
    ? []
    : (Array.from(new Set(data.allowedContractTypes || [])) as ContractType[]);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from('users').insert({
      id,
      name: data.name.trim(),
      email: cleanEmail,
      role: data.role,
      avatar_initials: avatarInitials,
      status,
      password_hash: cleanPassword,
      access_all_companies: accessAllCompanies,
      allowed_company_ids: allowedCompanyIds,
      access_all_contract_types: accessAllContractTypes,
      allowed_contract_types: allowedContractTypes,
      created_at: now,
      updated_at: now
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return {
      success: true,
      user: {
        id,
        name: data.name.trim(),
        email: cleanEmail,
        role: data.role,
        avatarInitials,
        status,
        accessAllCompanies,
        allowedCompanyIds,
        accessAllContractTypes,
        allowedContractTypes,
        createdAt: now.split('T')[0] || now
      }
    };
  }

  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT INTO users (
      id, name, email, role, avatar_initials, status, password_hash,
      access_all_companies, allowed_company_ids, access_all_contract_types, allowed_contract_types,
      created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  try {
    stmt.run(
      id,
      data.name.trim(),
      cleanEmail,
      data.role,
      avatarInitials,
      status,
      cleanPassword,
      accessAllCompanies ? 1 : 0,
      JSON.stringify(allowedCompanyIds),
      accessAllContractTypes ? 1 : 0,
      JSON.stringify(allowedContractTypes),
      now,
      now
    );

    return {
      success: true,
      user: {
        id,
        name: data.name.trim(),
        email: cleanEmail,
        role: data.role,
        avatarInitials,
        status,
        accessAllCompanies,
        allowedCompanyIds,
        accessAllContractTypes,
        allowedContractTypes,
        createdAt: now.split('T')[0] || now
      }
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao inserir no banco de dados';
    return { success: false, error: message };
  }
}

export async function updateDbUser(
  userId: string,
  data: {
    name: string;
    email: string;
    role: UserRole;
    password?: string;
    status?: 'ativo' | 'inativo';
    accessAllCompanies?: boolean;
    allowedCompanyIds?: string[];
    accessAllContractTypes?: boolean;
    allowedContractTypes?: ContractType[];
  }
): Promise<{ success: boolean; user?: User; error?: string }> {
  const existing = await getUserById(userId);
  if (!existing) {
    return { success: false, error: 'Usuário não encontrado.' };
  }

  const cleanEmail = data.email.trim().toLowerCase();
  const emailOwner = await getUserByEmail(cleanEmail);
  if (emailOwner && emailOwner.id !== userId) {
    return { success: false, error: 'Este e-mail já pertence a outro usuário.' };
  }

  const avatarInitials = generateInitials(data.name);
  const status = data.status || existing.status;
  const newPassword = data.password && data.password.trim().length > 0 ? data.password.trim() : existing.passwordHash;
  const now = new Date().toISOString();

  const isAdmin = data.role === 'Administrador' || cleanEmail === 'admin@collab.com.br';
  const accessAllCompanies = isAdmin
    ? true
    : data.accessAllCompanies !== undefined
      ? data.accessAllCompanies
      : existing.accessAllCompanies;
  const allowedCompanyIds = accessAllCompanies
    ? []
    : Array.from(new Set(data.allowedCompanyIds ?? existing.allowedCompanyIds ?? []));
  const accessAllContractTypes = isAdmin
    ? true
    : data.accessAllContractTypes !== undefined
      ? data.accessAllContractTypes
      : existing.accessAllContractTypes;
  const allowedContractTypes = accessAllContractTypes
    ? []
    : (Array.from(new Set(data.allowedContractTypes ?? existing.allowedContractTypes ?? [])) as ContractType[]);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase
      .from('users')
      .update({
        name: data.name.trim(),
        email: cleanEmail,
        role: data.role,
        avatar_initials: avatarInitials,
        status,
        password_hash: newPassword,
        access_all_companies: accessAllCompanies,
        allowed_company_ids: allowedCompanyIds,
        access_all_contract_types: accessAllContractTypes,
        allowed_contract_types: allowedContractTypes,
        updated_at: now
      })
      .eq('id', userId);

    if (error) {
      return { success: false, error: error.message };
    }

    return {
      success: true,
      user: {
        id: userId,
        name: data.name.trim(),
        email: cleanEmail,
        role: data.role,
        avatarInitials,
        status,
        accessAllCompanies,
        allowedCompanyIds,
        accessAllContractTypes,
        allowedContractTypes,
        createdAt: existing.createdAt
      }
    };
  }

  const db = getDatabase();
  const stmt = db.prepare(`
    UPDATE users 
    SET name = ?, email = ?, role = ?, avatar_initials = ?, status = ?, password_hash = ?,
        access_all_companies = ?, allowed_company_ids = ?, access_all_contract_types = ?, allowed_contract_types = ?,
        updated_at = ?
    WHERE id = ?
  `);

  try {
    stmt.run(
      data.name.trim(),
      cleanEmail,
      data.role,
      avatarInitials,
      status,
      newPassword,
      accessAllCompanies ? 1 : 0,
      JSON.stringify(allowedCompanyIds),
      accessAllContractTypes ? 1 : 0,
      JSON.stringify(allowedContractTypes),
      now,
      userId
    );

    return {
      success: true,
      user: {
        id: userId,
        name: data.name.trim(),
        email: cleanEmail,
        role: data.role,
        avatarInitials,
        status,
        accessAllCompanies,
        allowedCompanyIds,
        accessAllContractTypes,
        allowedContractTypes,
        createdAt: existing.createdAt
      }
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao atualizar no banco de dados';
    return { success: false, error: message };
  }
}

export async function deleteDbUser(
  userId: string,
  currentLoggedUserId?: string
): Promise<{ success: boolean; error?: string }> {
  const existing = await getUserById(userId);
  if (!existing) {
    return { success: false, error: 'Usuário não encontrado.' };
  }

  if (currentLoggedUserId && userId === currentLoggedUserId) {
    return { success: false, error: 'Você não pode excluir sua própria conta ativa.' };
  }

  if (existing.email.toLowerCase() === 'admin@collab.com.br') {
    return { success: false, error: 'O administrador principal do sistema não pode ser removido.' };
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from('users').delete().eq('id', userId);
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  }

  const db = getDatabase();
  const stmt = db.prepare('DELETE FROM users WHERE id = ?');

  try {
    stmt.run(userId);
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao remover do banco de dados';
    return { success: false, error: message };
  }
}
