import { AuthSession, LoginCredentials, User } from '@/types/auth';

const SESSION_KEY = 'collabdocs_auth_session_v1';

// -------------------------------------------------------------
// AUTENTICAÇÃO E SESSÃO (100% VIA BANCO DE DADOS)
// -------------------------------------------------------------

export async function loginUser(
  credentials: LoginCredentials
): Promise<{ success: boolean; session?: AuthSession; error?: string }> {
  const cleanEmail = credentials.email.trim().toLowerCase();
  const cleanPassword = credentials.password.trim();

  if (!cleanEmail || !cleanPassword) {
    return { success: false, error: 'Por favor, informe e-mail e senha.' };
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: cleanEmail,
        password: cleanPassword,
        rememberMe: credentials.rememberMe
      })
    });

    const data = await res.json();
    if (res.ok && data.success && data.session) {
      saveSession(data.session);
      return { success: true, session: data.session };
    }

    return {
      success: false,
      error: data.error || 'E-mail ou senha incorretos. Verifique suas credenciais.'
    };
  } catch (err) {
    console.error('Erro ao autenticar contra o banco de dados:', err);
    return {
      success: false,
      error: 'Não foi possível conectar ao servidor de autenticação. Tente novamente.'
    };
  }
}

export function saveSession(session: AuthSession): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (err) {
    console.error('Erro ao salvar sessão:', err);
  }
}

export function updateSessionUser(updatedUser: User): AuthSession | null {
  const current = getStoredSession();
  if (!current || current.user.id !== updatedUser.id) return current;
  const nextSession: AuthSession = {
    ...current,
    user: updatedUser
  };
  saveSession(nextSession);
  return nextSession;
}

export function getStoredSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;

    const session: AuthSession = JSON.parse(raw);
    if (!session || !session.user || !session.expiresAt) return null;

    if (new Date(session.expiresAt).getTime() < Date.now()) {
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
  } catch {
    // ignore
  }
}
