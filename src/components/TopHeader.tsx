'use client';

import React from 'react';
import { User } from '@/types/auth';
import { canImportContracts } from '@/lib/accessControl';
import { useTheme } from '@/contexts/ThemeContext';
import { Bell, PlusCircle, Calendar, LogOut, Database, Sun, Moon, Menu } from 'lucide-react';
import { NavItemKey } from './Sidebar';

interface TopHeaderProps {
  currentNav: NavItemKey;
  onOpenUpload: () => void;
  onSelectNav: (nav: NavItemKey) => void;
  onOpenMobileMenu?: () => void;
  urgentAlertsCount: number;
  currentUser?: User | null;
  onLogout?: () => void;
}

const NAV_TITLES: Record<NavItemKey, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard Executivo', subtitle: 'Visão consolidada de vigência, riscos e métricas da carteira' },
  all: { title: 'Todos os Contratos', subtitle: 'Catálogo completo de contratos ativos e arquivados' },
  trabalho: { title: 'Trabalho (CLT & PJ)', subtitle: 'Contratos empregatícios e prestadores de pessoa jurídica' },
  aluguel: { title: 'Locações & Imóveis', subtitle: 'Contratos de aluguel comercial e residencial' },
  temporario: { title: 'Trabalho Temporário', subtitle: 'Contratos por prazo determinado e safras (Lei 6.019/74)' },
  servicos: { title: 'Prestação de Serviços', subtitle: 'Fornecedores, TI, facilities e consultorias' },
  vencendo: { title: 'Contratos a Vencer (≤ 30 dias)', subtitle: 'Prazos críticos demandando aviso prévio ou renegociação' },
  anomalias: { title: 'Contratos Fora do Padrão', subtitle: 'Auditoria de irregularidades, ausência de testemunhas e datas' },
  vencidos: { title: 'Contratos Vencidos', subtitle: 'Instrumentos expirados pendentes de rescisão ou aditivo' },
  empresas: { title: 'Empresas & Filiais', subtitle: 'Cadastro de CNPJ, razão social e endereço das unidades do grupo' },
  usuarios: { title: 'Gestão de Usuários & Acessos', subtitle: 'Controle de perfis, permissões por empresa/tipo e credenciais ativas' }
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  currentNav,
  onOpenUpload,
  onSelectNav,
  onOpenMobileMenu,
  urgentAlertsCount,
  currentUser,
  onLogout
}) => {
  const { isDark, toggleTheme } = useTheme();
  const meta = NAV_TITLES[currentNav] || NAV_TITLES.dashboard;
  const [todayFormatted, setTodayFormatted] = React.useState<string>('Novembro de 2026');
  const [dbInfo, setDbInfo] = React.useState<{ provider: string; engine: string }>({
    provider: 'checking',
    engine: 'Verificando conexão...'
  });

  React.useEffect(() => {
    try {
      const formatted = new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date());
      setTodayFormatted(formatted);
    } catch {
      // ignore
    }

    fetch('/api/db/stats', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (data?.provider === 'unconfigured' || data?.provider === 'error') {
          setDbInfo({
            provider: data.provider,
            engine: data.error || data.engine || 'Supabase não configurado na Vercel'
          });
        } else if (data?.success) {
          setDbInfo({
            provider: data.provider || 'sqlite',
            engine: data.engine || 'Banco de dados ativo'
          });
        } else {
          setDbInfo({
            provider: 'error',
            engine: data?.error || 'Falha na conexão com o banco de dados'
          });
        }
      })
      .catch(() => {
        setDbInfo({ provider: 'error', engine: 'Falha ao consultar status do banco de dados' });
      });
  }, []);

  return (
    <header className={`sticky top-0 z-20 backdrop-blur-xl border-b px-4 sm:px-6 lg:px-8 py-3 sm:py-4 flex items-center justify-between gap-2 transition-colors ${
      isDark 
        ? 'bg-[#08090C]/90 border-white/[0.06]' 
        : 'bg-white/90 border-slate-200 shadow-xs'
    }`}>
      {/* Left: Mobile Hamburger + Breadcrumbs & Section Title */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menu de navegação"
            className={`lg:hidden p-2 rounded-xl border shrink-0 transition active:scale-95 ${
              isDark
                ? 'bg-[#12141D] border-white/[0.08] text-slate-200 hover:border-[#FE5301]/50'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#FE5301]/50'
            }`}
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="min-w-0">
          <div className={`hidden sm:flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}>
            <span className="text-[#FE5301]">COLLABDOCS</span>
            <span>/</span>
            <span className={`font-extrabold truncate ${isDark ? 'text-white' : 'text-slate-800'}`}>{meta.title}</span>
          </div>
          <h1 className={`text-base sm:text-xl font-black tracking-tight sm:mt-0.5 truncate ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            {meta.title}
          </h1>
        </div>
      </div>

      {/* Right: Actions, Date & Alerts */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          title={isDark ? "Alternar para Tema Claro" : "Alternar para Tema Escuro"}
          className={`p-2.5 rounded-xl border transition flex items-center justify-center ${
            isDark
              ? 'bg-[#12141D] border-white/[0.08] hover:border-amber-400/50 text-slate-300 hover:text-amber-400'
              : 'bg-slate-50 border-slate-200 hover:border-[#FE5301]/50 text-slate-700 hover:text-[#FE5301] shadow-xs'
          }`}
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-700" />
          )}
        </button>

        {/* Database Status Pill */}
        <div 
          title={dbInfo.engine}
          className={`hidden md:flex items-center gap-2 text-[11px] font-bold px-3 py-2 rounded-xl border transition-colors ${
            dbInfo.provider === 'unconfigured' || dbInfo.provider === 'error'
              ? isDark
                ? 'text-rose-200 bg-rose-950/60 border-rose-500/40'
                : 'text-rose-800 bg-rose-50 border-rose-300'
              : isDark 
                ? 'text-slate-300 bg-[#12141D] border-white/[0.06]' 
                : 'text-slate-700 bg-slate-50 border-slate-200'
          }`}
        >
          <Database className={`w-3.5 h-3.5 ${
            dbInfo.provider === 'unconfigured' || dbInfo.provider === 'error' ? 'text-rose-500' : 'text-[#FE5301]'
          }`} />
          <span className={
            dbInfo.provider === 'unconfigured' || dbInfo.provider === 'error'
              ? isDark ? 'text-rose-300' : 'text-rose-700'
              : isDark ? 'text-slate-400' : 'text-slate-500'
          }>BD:</span>
          <span className={`flex items-center gap-1.5 ${
            dbInfo.provider === 'unconfigured' || dbInfo.provider === 'error'
              ? isDark ? 'text-rose-100' : 'text-rose-900'
              : isDark ? 'text-white' : 'text-slate-900'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${
              dbInfo.provider === 'supabase'
                ? 'bg-emerald-500'
                : dbInfo.provider === 'unconfigured' || dbInfo.provider === 'error'
                  ? 'bg-rose-500'
                  : 'bg-amber-400'
            }`} />
            {dbInfo.provider === 'supabase'
              ? 'Supabase'
              : dbInfo.provider === 'unconfigured'
                ? 'Sem Supabase'
                : dbInfo.provider === 'error'
                  ? 'Erro BD'
                  : dbInfo.provider === 'checking'
                    ? 'Conectando...'
                    : 'SQLite'}
          </span>
        </div>

        {/* Date Display */}
        <div className={`hidden sm:flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-xl border transition-colors ${
          isDark 
            ? 'text-slate-300 bg-[#12141D] border-white/[0.06]' 
            : 'text-slate-700 bg-slate-50 border-slate-200'
        }`}>
          <Calendar className="w-3.5 h-3.5 text-[#FE5301]" />
          <span className="capitalize">{todayFormatted}</span>
        </div>

        {/* Bell Alerts Button */}
        <button
          onClick={() => onSelectNav('vencendo')}
          title="Ver alertas urgentes"
          className={`relative p-2.5 rounded-xl border transition ${
            isDark
              ? 'bg-[#12141D] border-white/[0.08] hover:border-[#FE5301]/50 text-slate-300 hover:text-white'
              : 'bg-slate-50 border-slate-200 hover:border-[#FE5301]/50 text-slate-700 hover:text-[#FE5301]'
          }`}
        >
          <Bell className="w-4 h-4 text-[#FE5301]" />
          {urgentAlertsCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#E5484D] text-white text-[10px] font-black flex items-center justify-center animate-pulse">
              {urgentAlertsCount}
            </span>
          )}
        </button>

        {/* Action Button (Collab Orange) — Desktop & Tablet (no mobile fica na barra inferior) */}
        {canImportContracts(currentUser) && (
          <button
            onClick={onOpenUpload}
            className="hidden sm:inline-flex items-center gap-2 bg-[#FE5301] hover:bg-[#FF6A1A] active:scale-[0.98] text-white text-xs font-black px-4 py-2.5 rounded-xl shadow-lg shadow-[#FE5301]/25 transition"
          >
            <PlusCircle className="w-4 h-4 text-white" strokeWidth={2.5} />
            <span>Importar</span>
          </button>
        )}

        {/* User Pill & Logout Button */}
        {currentUser && (
          <div className={`hidden md:flex items-center gap-2 pl-2 border-l ${
            isDark ? 'border-white/[0.08]' : 'border-slate-200'
          }`}>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-colors ${
              isDark 
                ? 'bg-[#12141D] border-white/[0.06]' 
                : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-[#FE5301] to-[#FF7A33] text-white text-[10px] font-black flex items-center justify-center">
                {currentUser.avatarInitials}
              </div>
              <div className="text-left">
                <span className={`text-xs font-bold block leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{currentUser.name}</span>
                <span className="text-[9px] text-[#FE5301] font-semibold block leading-tight">{currentUser.role}</span>
              </div>
            </div>
            {onLogout && (
              <button
                onClick={onLogout}
                title="Sair do sistema"
                className={`p-2 rounded-xl border transition ${
                  isDark
                    ? 'bg-[#12141D] border-white/[0.08] text-slate-400 hover:text-[#E5484D] hover:bg-[#E5484D]/10'
                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-[#E5484D] hover:bg-rose-50'
                }`}
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
