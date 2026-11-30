import { getDatabase } from './index';
import { User, UserRecord, UserRole } from '@/types/auth';

export function getAllUsers(): UserRecord[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, name, email, role, avatar_initials as avatarInitials, status, password_hash as passwordHash, created_at as createdAt
    FROM users
    ORDER BY created_at DESC
  `);
  return stmt.all() as unknown as UserRecord[];
}

export function getUserById(id: string): UserRecord | null {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, name, email, role, avatar_initials as avatarInitials, status, password_hash as passwordHash, created_at as createdAt
    FROM users
    WHERE id = ?
  `);
  const user = stmt.get(id);
  return user ? (user as unknown as UserRecord) : null;
}

export function getUserByEmail(email: string): UserRecord | null {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, name, email, role, avatar_initials as avatarInitials, status, password_hash as passwordHash, created_at as createdAt
    FROM users
    WHERE LOWER(email) = LOWER(?)
  `);
  const user = stmt.get(email.trim());
  return user ? (user as unknown as UserRecord) : null;
}

export function generateInitials(name: string): string {
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1 && parts[0]) return parts[0].slice(0, 2).toUpperCase();
  const first = parts[0] ? parts[0][0] : '';
  const last = parts[parts.length - 1] ? parts[parts.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
}

export function createDbUser(data: {
  name: string;
  email: string;
  role: UserRole;
  password: string;
  status?: 'ativo' | 'inativo';
}): { success: boolean; user?: User; error?: string } {
  const cleanEmail = data.email.trim().toLowerCase();

  // Validação de e-mail existente
  const existing = getUserByEmail(cleanEmail);
  if (existing) {
    return { success: false, error: 'Já existe um usuário cadastrado com este e-mail.' };
  }

  if (!data.name.trim()) {
    return { success: false, error: 'O nome completo é obrigatório.' };
  }

  if (!data.password || data.password.length < 4) {
    return { success: false, error: 'A senha deve conter no mínimo 4 caracteres.' };
  }

  const db = getDatabase();
  const id = `usr-${Date.now()}`;
  const avatarInitials = generateInitials(data.name);
  const status = data.status || 'ativo';
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO users (id, name, email, role, avatar_initials, status, password_hash, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  try {
    stmt.run(id, data.name.trim(), cleanEmail, data.role, avatarInitials, status, data.password, now, now);
    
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

export function updateDbUser(
  userId: string,
  data: {
    name: string;
    email: string;
    role: UserRole;
    password?: string;
    status?: 'ativo' | 'inativo';
  }
): { success: boolean; user?: User; error?: string } {
  const db = getDatabase();
  const existing = getUserById(userId);
  if (!existing) {
    return { success: false, error: 'Usuário não encontrado.' };
  }

  const cleanEmail = data.email.trim().toLowerCase();
  const emailOwner = getUserByEmail(cleanEmail);
  if (emailOwner && emailOwner.id !== userId) {
    return { success: false, error: 'Este e-mail já pertence a outro usuário.' };
  }

  const avatarInitials = generateInitials(data.name);
  const status = data.status || existing.status;
  const newPassword = data.password && data.password.trim().length > 0 ? data.password.trim() : existing.passwordHash;
  const now = new Date().toISOString();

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

export function deleteDbUser(userId: string, currentLoggedUserId?: string): { success: boolean; error?: string } {
  const existing = getUserById(userId);
  if (!existing) {
    return { success: false, error: 'Usuário não encontrado.' };
  }

  if (currentLoggedUserId && userId === currentLoggedUserId) {
    return { success: false, error: 'Você não pode excluir sua própria conta ativa.' };
  }

  if (existing.email.toLowerCase() === 'admin@collab.com.br') {
    return { success: false, error: 'O administrador principal do sistema não pode ser removido.' };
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
