'use client';

import React, { useState, useEffect } from 'react';
import { AuthSession } from '@/types/auth';
import { loginUser, loginWithGoogle } from '@/lib/authService';
import { useTheme } from '@/contexts/ThemeContext';
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  LogIn, 
  AlertCircle, 
  ShieldCheck, 
  Loader2, 
  Sun,
  Moon
} from 'lucide-react';

interface LoginViewProps {
  onLoginSuccess: (session: AuthSession) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const { isDark, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const authError = params.get('authError');
      if (authError) {
        setError(authError);
        params.delete('authError');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleGoogleLogin = async () => {
    setError(null);
    setIsGoogleLoading(true);
    try {
      const result = await loginWithGoogle();
      if (!result.success) {
        setError(result.error || 'Não foi possível iniciar o login com Google.');
        setIsGoogleLoading(false);
      }
    } catch {
      setError('Falha ao iniciar autenticação com o Google.');
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const result = await loginUser({ email, password, rememberMe });
      if (result.success && result.session) {
        onLoginSuccess(result.session);
      } else {
        setError(result.error || 'Credenciais inválidas.');
      }
    } catch {
      setError('Falha ao autenticar. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const logoSrc = isDark ? '/logo/collabdocs-dark-mode.png' : '/logo/collabdocs-transparent.png';

  return (
    <div className={`min-h-screen flex flex-col justify-center items-center p-4 relative overflow-hidden select-none transition-colors duration-200 ${
      isDark ? 'bg-[#08090C]' : 'bg-[#F4F6F9]'
    }`}>
      {/* Botão de Alternância de Tema no Canto Superior Direito */}
      <div className="absolute top-5 right-5 z-20">
        <button
          onClick={toggleTheme}
          title={isDark ? "Alternar para Tema Claro" : "Alternar para Tema Escuro"}
          className={`p-2.5 rounded-xl border transition flex items-center justify-center ${
            isDark
              ? 'bg-[#12141D] border-white/[0.08] hover:border-amber-400/50 text-slate-300 hover:text-amber-400'
              : 'bg-white border-slate-200 hover:border-[#FE5301]/50 text-slate-700 hover:text-[#FE5301] shadow-xs'
          }`}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
        </button>
      </div>

      {/* Background glow accents */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#FE5301]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-[#FE5301]/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10">
        {/* Card de Login */}
        <div className={`rounded-3xl border p-7 sm:p-9 space-y-6 transition-colors ${
          isDark 
            ? 'bg-[#12141D] border-white/[0.08] shadow-2xl' 
            : 'bg-white border-slate-200 shadow-xl'
        }`}>
          {/* Logo em Destaque */}
          <div className="flex flex-col items-center justify-center py-2">
            <img
              src={logoSrc}
              alt="CollabDocs - Gestão de Documentos"
              className="h-20 sm:h-24 w-auto max-w-[300px] object-contain"
            />
          </div>

          {/* Banner de Erro */}
          {error && (
            <div className="p-3.5 rounded-xl bg-[#E5484D]/10 border border-[#E5484D]/30 text-[#FF6369] text-xs flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-[#E5484D] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Formulário de Login */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Input E-mail */}
            <div className="space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                E-mail Corporativo
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ex: admin@collab.com.br"
                  className={`w-full pl-10 pr-3.5 py-2.5 text-xs border rounded-xl focus:outline-none focus:border-[#FE5301] transition ${
                    isDark 
                      ? 'bg-[#181B26] border-white/[0.08] text-white placeholder-slate-500' 
                      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                  }`}
                />
              </div>
            </div>

            {/* Input Senha */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  Senha de Acesso
                </label>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full pl-10 pr-10 py-2.5 text-xs border rounded-xl focus:outline-none focus:border-[#FE5301] transition ${
                    isDark 
                      ? 'bg-[#181B26] border-white/[0.08] text-white placeholder-slate-500' 
                      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute right-3.5 top-3 transition ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-700'}`}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Lembrar de mim */}
            <div className="flex items-center text-xs pt-1">
              <label className={`flex items-center gap-2 cursor-pointer ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-400 text-[#FE5301] focus:ring-0 focus:outline-none accent-[#FE5301]"
                />
                <span>Lembrar meu acesso</span>
              </label>
            </div>

            {/* Botão Entrar */}
            <button
              type="submit"
              disabled={isLoading || isGoogleLoading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#FE5301] hover:bg-[#FF6A1A] active:scale-[0.98] disabled:opacity-70 text-white font-black text-xs rounded-xl shadow-lg shadow-[#FE5301]/25 transition mt-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Validando Credenciais...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Acessar Portal CollabDocs</span>
                </>
              )}
            </button>
          </form>

          {/* Divisor */}
          <div className="relative flex items-center py-0.5">
            <div className={`flex-1 border-t ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`} />
            <span className={`px-3 text-[11px] font-semibold uppercase tracking-wider ${
              isDark ? 'text-slate-500' : 'text-slate-400'
            }`}>
              ou
            </span>
            <div className={`flex-1 border-t ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`} />
          </div>

          {/* Botão Entrar com Google */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoading || isGoogleLoading}
            className={`w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border font-bold text-xs active:scale-[0.98] disabled:opacity-70 transition ${
              isDark
                ? 'bg-[#181B26] hover:bg-[#1F2331] border-white/[0.12] text-white'
                : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800 shadow-xs'
            }`}
          >
            {isGoogleLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#FE5301]" />
                <span>Redirecionando para o Google...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                <span>Entrar com conta Google</span>
              </>
            )}
          </button>
        </div>

        {/* Rodapé Seguro */}
        <div className={`text-center text-[11px] mt-4 flex items-center justify-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          <ShieldCheck className="w-3.5 h-3.5 text-[#30A46C]" />
          <span>Ambiente Autenticado • Grupo Collab S.A.</span>
        </div>
      </div>
    </div>
  );
};
