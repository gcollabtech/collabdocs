'use client';

import React, { useState } from 'react';
import { AuthSession } from '@/types/auth';
import { loginUser, DEFAULT_USERS } from '@/lib/authService';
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

  const handleQuickLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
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
          {/* Logo e Título */}
          <div className="flex flex-col items-center text-center space-y-3">
            <img
              src={logoSrc}
              alt="CollabDocs Logo"
              className="h-12 w-auto object-contain"
            />
            <div>
              <h2 className={`text-base font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Acesso ao Portal Corporativo
              </h2>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Entre com seu e-mail e senha institucional
              </p>
            </div>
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
            <div className="flex items-center justify-between text-xs pt-1">
              <label className={`flex items-center gap-2 cursor-pointer ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-400 text-[#FE5301] focus:ring-0 focus:outline-none accent-[#FE5301]"
                />
                <span>Lembrar meu acesso</span>
              </label>
              <span className="text-[#FE5301] text-[11px] font-semibold hover:underline cursor-pointer">
                Suporte de acesso
              </span>
            </div>

            {/* Botão Entrar */}
            <button
              type="submit"
              disabled={isLoading}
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

          {/* Contas de Demonstração Rápidas */}
          <div className={`pt-4 border-t space-y-2.5 ${isDark ? 'border-white/[0.06]' : 'border-slate-100'}`}>
            <span className={`text-[10px] font-extrabold uppercase tracking-widest block text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Acesso Rápido de Teste (1 Clique)
            </span>
            <div className="space-y-1.5">
              {DEFAULT_USERS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleQuickLogin(u.email, u.passwordHash)}
                  className={`w-full p-2.5 rounded-xl border transition text-left flex items-center justify-between group ${
                    isDark 
                      ? 'border-white/[0.05] bg-[#181B26]/60 hover:bg-[#1E2232] hover:border-[#FE5301]/30' 
                      : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100 hover:border-[#FE5301]/30 shadow-2xs'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className={`text-xs font-bold transition truncate ${isDark ? 'text-white group-hover:text-[#FE5301]' : 'text-slate-800 group-hover:text-[#FE5301]'}`}>
                      {u.name}
                    </div>
                    <div className={`text-[10px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {u.role} • {u.email}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-[#FE5301] px-2 py-0.5 rounded bg-[#FE5301]/10 group-hover:bg-[#FE5301]/20 shrink-0">
                    Preencher
                  </span>
                </button>
              ))}
            </div>
          </div>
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
