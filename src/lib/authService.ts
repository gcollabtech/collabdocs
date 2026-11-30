import { AuthSession, LoginCredentials, User, UserRecord, UserRole } from '@/types/auth';

const SESSION_KEY = 'collabdocs_auth_session_v1';
const USERS_STORAGE_KEY = 'collabdocs_users_db_v1';

export const DEFAULT_USERS: UserRecord[] = [
  {
    id: 'usr-1',
    name: 'Rodrigo Fragoso',
    email: 'admin@collab.com.br',
    role: 'Diretor Jurídico',
    avatarInitials: 'RF',
    status: 'ativo',
    createdAt: '2024-01-15',
    passwordHash: 'collab2026'
  },
  {
    id: 'usr-2',
    name: 'Mariana Duarte',
    email: 'juridico@collab.com.br',
    role: 'Gestor de Contratos',
    avatarInitials: 'MD',
    status: 'ativo',
    createdAt: '2024-03-10',
    passwordHash: 'juridico123'
  },
  {
    id: 'usr-3',
    name: 'Lucas Silveira',
    email: 'compliance@collab.com.br',
    role: 'Analista de Compliance',
    avatarInitials: 'LS',
    status: 'ativo',
    createdAt: '2024-06-20',
    passwordHash: 'compliance123'
  }
];

// Gerar iniciais para o avatar
export function generateInitials(name: string): string {
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1 && parts[0]) return parts[0].slice(0, 2).toUpperCase();
  const first = parts[0] ? parts[0][0] : '';
  const last = parts[parts.length - 1] ? parts[parts.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
}

// -------------------------------------------------------------
// GESTÃO DE USUÁRIOS (CRUD)
// -------------------------------------------------------------

export function getStoredUsers(): UserRecord[] {
  if (typeof window === 'undefined') return DEFAULT_USERS;
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(DEFAULT_USERS));
      return DEFAULT_USERS;
    }
    const parsed: UserRecord[] = JSON.parse(raw);
    return parsed.length > 0 ? parsed : DEFAULT_USERS;
  } catch (err) {
    console.error('Erro ao ler usuários:', err);
    return DEFAULT_USERS;
  }
}

export function saveUsers(users: UserRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch (err) {
    console.error('Erro ao salvar usuários:', err);
  }
}

export function createUser(data: {
  name: string;
  email: string;
  role: UserRole;
  password: string;
  status?: 'ativo' | 'inativo';
}): { success: boolean; user?: User; error?: string } {
  const users = getStoredUsers();
  const cleanEmail = data.email.trim().toLowerCase();

  // Validação de e-mail duplicado
  if (users.some(u => u.email.toLowerCase() === cleanEmail)) {
    return { success: false, error: 'Já existe um usuário cadastrado com este e-mail.' };
  }

  if (!data.name.trim()) {
    return { success: false, error: 'O nome completo é obrigatório.' };
  }

  if (!data.password || data.password.length < 4) {
    return { success: false, error: 'A senha deve conter no mínimo 4 caracteres.' };
  }

  const newUser: UserRecord = {
    id: `usr-${Date.now()}`,
    name: data.name.trim(),
    email: cleanEmail,
    role: data.role,
    avatarInitials: generateInitials(data.name),
    status: data.status || 'ativo',
    createdAt: new Date().toISOString().split('T')[0] || '2026-11-30',
    passwordHash: data.password
  };

  const updatedList = [newUser, ...users];
  saveUsers(updatedList);

  const { passwordHash, ...userClean } = newUser;
  return { success: true, user: userClean };
}

export function updateUser(
  userId: string,
  data: {
    name: string;
    email: string;
    role: UserRole;
    password?: string;
    status?: 'ativo' | 'inativo';
  }
): { success: boolean; user?: User; error?: string } {
  const users = getStoredUsers();
  const index = users.findIndex(u => u.id === userId);

  if (index === -1) {
    return { success: false, error: 'Usuário não encontrado.' };
  }

  const cleanEmail = data.email.trim().toLowerCase();
  // Verificar se outro usuário já usa esse e-mail
  if (users.some(u => u.id !== userId && u.email.toLowerCase() === cleanEmail)) {
    return { success: false, error: 'Este e-mail já pertence a outro usuário.' };
  }

  const target = users[index];
  if (!target) {
    return { success: false, error: 'Usuário inválido.' };
  }

  const updatedRecord: UserRecord = {
    ...target,
    name: data.name.trim(),
    email: cleanEmail,
    role: data.role,
    avatarInitials: generateInitials(data.name),
    status: data.status || target.status || 'ativo',
    passwordHash: data.password && data.password.trim().length > 0 ? data.password.trim() : target.passwordHash
  };

  users[index] = updatedRecord;
  saveUsers(users);

  // Se o usuário atualizou os próprios dados, sincronizar a sessão ativa
  const currentSession = getStoredSession();
  if (currentSession && currentSession.user.id === userId) {
    const { passwordHash, ...userClean } = updatedRecord;
    saveSession({
      ...currentSession,
      user: userClean
    });
  }

  const { passwordHash, ...userClean } = updatedRecord;
  return { success: true, user: userClean };
}

export function deleteUser(userId: string, currentLoggedUserId?: string): { success: boolean; error?: string } {
  const users = getStoredUsers();
  const target = users.find(u => u.id === userId);

  if (!target) {
    return { success: false, error: 'Usuário não encontrado.' };
  }

  // Proteção: não permitir excluir a si mesmo
  if (currentLoggedUserId && target.id === currentLoggedUserId) {
    return { success: false, error: 'Você não pode excluir a sua própria conta ativa.' };
  }

  // Proteção: não permitir excluir o admin principal do sistema
  if (target.email.toLowerCase() === 'admin@collab.com.br') {
    return { success: false, error: 'O usuário administrador principal não pode ser excluído.' };
  }

  const filtered = users.filter(u => u.id !== userId);
  saveUsers(filtered);
  return { success: true };
}

export function resetUsersToDefault(): UserRecord[] {
  saveUsers(DEFAULT_USERS);
  return DEFAULT_USERS;
}

// -------------------------------------------------------------
// AUTENTICAÇÃO E SESSÃO
// -------------------------------------------------------------

export async function loginUser(credentials: LoginCredentials): Promise<{ success: boolean; session?: AuthSession; error?: string }> {
  const cleanEmail = credentials.email.trim().toLowerCase();
  const cleanPassword = credentials.password.trim();

  if (!cleanEmail || !cleanPassword) {
    return { success: false, error: 'Por favor, informe e-mail e senha.' };
  }

  // 1. Tentar autenticação direta contra o banco SQLite via API
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password: cleanPassword
        })
      });
      const data = await res.json();
      if (data.success && data.session) {
        saveSession(data.session);
        return { success: true, session: data.session };
      } else if (data.error) {
        return { success: false, error: data.error };
      }
    } catch (err) {
      console.warn('API de login indisponível, recorrendo ao fallback local:', err);
    }
  }

  // 2. Fallback de contingência local
  await new Promise(res => setTimeout(res, 250));

  const allUsers = getStoredUsers();
  const userFound = allUsers.find(
    u => u.email.toLowerCase() === cleanEmail && u.passwordHash === cleanPassword
  );

  if (!userFound) {
    return { success: false, error: 'E-mail ou senha incorretos. Verifique suas credenciais.' };
  }

  if (userFound.status === 'inativo') {
    return { success: false, error: 'Este usuário está inativo no sistema. Procure o administrador.' };
  }

  const session: AuthSession = {
    user: {
      id: userFound.id,
      name: userFound.name,
      email: userFound.email,
      role: userFound.role,
      avatarInitials: userFound.avatarInitials,
      status: userFound.status,
      createdAt: userFound.createdAt
    },
    token: `token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + (credentials.rememberMe ? 30 : 1) * 24 * 60 * 60 * 1000).toISOString()
  };

  saveSession(session);
  return { success: true, session };
}

export function saveSession(session: AuthSession): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (err) {
    console.error('Erro ao salvar sessão:', err);
  }
}

export function getStoredSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session: AuthSession = JSON.parse(raw);
    
    if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
      clearSession();
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch (err) {
    console.error('Erro ao limpar sessão:', err);
  }
}
