import { getDatabase } from './index';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { User, UserRecord, UserRole } from '@/types/auth';

interface SupabaseUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_initials: string;
  status: string;
  password_hash: string;
  created_at: string;
}

function mapSupabaseUser(row: SupabaseUserRow): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role as UserRole,
    avatarInitials: row.avatar_initials,
    status: (row.status as 'ativo' | 'inativo') || 'ativo',
    passwordHash: row.password_hash,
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

export async function getAllUsers(): Promise<UserRecord[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role, avatar_initials, status, password_hash, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Supabase getAllUsers: ${error.message}`);
    }
    return (data as SupabaseUserRow[] | null || []).map(mapSupabaseUser);
  }

  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, name, email, role, avatar_initials as avatarInitials, status, password_hash as passwordHash, created_at as createdAt
    FROM users
    ORDER BY created_at DESC
  `);
  return stmt.all() as unknown as UserRecord[];
}

export async function getUserById(id: string): Promise<UserRecord | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role, avatar_initials, status, password_hash, created_at')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase getUserById: ${error.message}`);
    }
    return data ? mapSupabaseUser(data as SupabaseUserRow) : null;
  }

  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, name, email, role, avatar_initials as avatarInitials, status, password_hash as passwordHash, created_at as createdAt
    FROM users
    WHERE id = ?
  `);
  const user = stmt.get(id);
  return user ? (user as unknown as UserRecord) : null;
}

export async function getUserByEmail(email: string): Promise<UserRecord | null> {
  const cleanEmail = email.trim().toLowerCase();
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role, avatar_initials, status, password_hash, created_at')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase getUserByEmail: ${error.message}`);
    }
    return data ? mapSupabaseUser(data as SupabaseUserRow) : null;
  }

  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, name, email, role, avatar_initials as avatarInitials, status, password_hash as passwordHash, created_at as createdAt
    FROM users
    WHERE LOWER(email) = LOWER(?)
  `);
  const user = stmt.get(cleanEmail);
  return user ? (user as unknown as UserRecord) : null;
}

export async function createDbUser(data: {
  name: string;
  email: string;
  role: UserRole;
  password: string;
  status?: 'ativo' | 'inativo';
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
        createdAt: now.split('T')[0] || now
      }
    };
  }

  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT INTO users (id, name, email, role, avatar_initials, status, password_hash, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  try {
    stmt.run(id, data.name.trim(), cleanEmail, data.role, avatarInitials, status, cleanPassword, now, now);

    return {
      success: true,
      user: {
        id,
        name: data.name.trim(),
        email: cleanEmail,
        role: data.role,
        avatarInitials,
        status,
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
        createdAt: existing.createdAt
      }
    };
  }

  const db = getDatabase();
  const stmt = db.prepare(`
    UPDATE users 
    SET name = ?, email = ?, role = ?, avatar_initials = ?, status = ?, password_hash = ?, updated_at = ?
    WHERE id = ?
  `);

  try {
    stmt.run(data.name.trim(), cleanEmail, data.role, avatarInitials, status, newPassword, now, userId);

    return {
      success: true,
      user: {
        id: userId,
        name: data.name.trim(),
        email: cleanEmail,
        role: data.role,
        avatarInitials,
        status,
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
