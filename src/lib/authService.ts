import { AuthSession, LoginCredentials, User } from '@/types/auth';
import { getSupabaseBrowserClient, getSupabaseBrowserClientAsync } from '@/lib/supabase/client';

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

export async function loginWithGoogle(): Promise<{ success: boolean; error?: string }> {
  if (typeof window === 'undefined') {
    return { success: false, error: 'Login com Google disponível apenas no navegador.' };
  }

  const { client: supabase, missing } = await getSupabaseBrowserClientAsync();
  if (!supabase) {
    const missingText =
      missing.length > 0
        ? missing.join(' e ')
        : 'NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY';
    return {
      success: false,
      error: `Autenticação Google indisponível na Vercel: adicione ${missingText} em Settings → Environment Variables (Production) e faça Redeploy.`
    };
  }

  try {
    const redirectTo = `${window.location.origin}/auth/callback`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          prompt: 'select_account'
        }
      }
    });

    if (error) {
      return {
        success: false,
        error: error.message || 'Não foi possível iniciar a autenticação com o Google.'
      };
    }

    return { success: true };
  } catch (err) {
    console.error('Erro ao iniciar login com Google:', err);
    return {
      success: false,
      error: 'Falha ao conectar com o serviço de autenticação do Google.'
    };
  }
}

export async function completeGoogleLogin(
  accessToken: string
): Promise<{ success: boolean; session?: AuthSession; error?: string }> {
  try {
    const res = await fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken })
    });

    const data = await res.json();
    if (res.ok && data.success && data.session) {
      saveSession(data.session);
      return { success: true, session: data.session };
    }

    return {
      success: false,
      error: data.error || 'Não foi possível autorizar sua conta Google no portal.'
    };
  } catch (err) {
    console.error('Erro ao validar login Google no servidor:', err);
    return {
      success: false,
      error: 'Falha de comunicação ao validar sua conta Google.'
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
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      void supabase.auth.signOut().catch(() => {});
    }
  } catch {
    // ignore
  }
}
