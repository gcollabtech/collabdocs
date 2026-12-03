'use client';

import React from 'react';
import { User, isUserAdmin } from '@/types/auth';
import { canAccessNavCategory, canImportContracts } from '@/lib/accessControl';
import { useTheme } from '@/contexts/ThemeContext';
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  Building, 
  Building2,
  Clock, 
  Briefcase, 
  AlertTriangle, 
  CalendarClock, 
  ShieldAlert, 
  PlusCircle, 
  RefreshCw,
  ChevronRight,
  LogOut,
  UserCog,
  X
} from 'lucide-react';

export type NavItemKey = 
  | 'dashboard'
  | 'all'
  | 'trabalho'
  | 'aluguel'
  | 'temporario'
  | 'servicos'
  | 'vencendo'
  | 'anomalias'
  | 'vencidos'
  | 'empresas'
  | 'usuarios';

interface SidebarProps {
  currentNav: NavItemKey;
  onSelectNav: (key: NavItemKey) => void;
  onOpenUpload: () => void;
  onResetData: () => void;
  totalContracts: number;
  expiringCount: number;
  anomaliesCount: number;
  expiredCount: number;
  currentUser?: User | null;
  onLogout?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentNav,
  onSelectNav,
  onOpenUpload,
  onResetData,
  totalContracts,
  expiringCount,
  anomaliesCount,
  expiredCount,
  currentUser,
  onLogout,
  isMobileOpen = false,
  onCloseMobile
}) => {
  const { isDark } = useTheme();

  const logoSrc = isDark ? '/logo/collabdocs-dark-mode.png' : '/logo/collabdocs-transparent.png';

  const handleSelectNav = (key: NavItemKey) => {
    onSelectNav(key);
    onCloseMobile?.();
  };

  const handleOpenUpload = () => {
    onCloseMobile?.();
    onOpenUpload();
  };

  const getNavBtnClass = (isActive: boolean) => {
    if (isActive) {
      return 'bg-[#FE5301] text-white font-black shadow-md shadow-[#FE5301]/25';
    }
    return isDark
      ? 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100';
  };

  const getBadgeClass = (isActive: boolean) => {
    if (isActive) {
      return 'bg-black/30 text-white';
    }
    return isDark
      ? 'bg-white/[0.08] text-slate-300'
      : 'bg-slate-100 text-slate-600 border border-slate-200';
  };

  const sidebarContent = (isDrawer: boolean) => (
    <aside className={`${isDrawer ? 'w-[84vw] max-w-[300px] h-full shadow-2xl' : 'hidden lg:flex w-72 h-screen sticky top-0'} shrink-0 border-r flex flex-col select-none z-20 transition-colors ${
      isDark 
        ? 'bg-[#0B0D13] border-white/[0.08] text-slate-300' 
        : 'bg-white border-slate-200 text-slate-700 shadow-sm'
    }`}>
      {/* 1. Header with Official CollabDocs Logo */}
      <div className={`p-5 border-b flex items-center ${isDrawer ? 'justify-between' : 'justify-center'} ${
        isDark ? 'border-white/[0.06]' : 'border-slate-100'
      }`}>
        <div 
          onClick={() => handleSelectNav('dashboard')}
          className="cursor-pointer transition hover:opacity-90 flex flex-col items-center"
        >
          <img
            src={logoSrc}
            alt="CollabDocs - Gestão de Documentos"
            className="h-9 sm:h-10 w-auto object-contain"
          />
        </div>
        {isDrawer && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Fechar menu"
            className={`p-2 rounded-xl transition ${
              isDark ? 'text-slate-400 hover:text-white hover:bg-white/[0.06]' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* 2. Primary CTA Button (Collab Orange) */}
      {canImportContracts(currentUser) && (
        <div className={`p-4 border-b ${isDark ? 'border-white/[0.04]' : 'border-slate-100'}`}>
          <button
            onClick={handleOpenUpload}
            className="w-full flex items-center justify-center gap-2 bg-[#FE5301] hover:bg-[#FF6A1A] active:scale-[0.98] text-white text-xs font-black py-3 px-4 rounded-xl shadow-lg shadow-[#FE5301]/25 transition"
          >
            <PlusCircle className="w-4 h-4 text-white" strokeWidth={2.5} />
            <span>Importar Novo Contrato</span>
          </button>
        </div>
      )}

      {/* 3. Navigation Links (Scrollable) */}
      <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-6">
        {/* Seção: Visão Geral */}
        <div>
          <span className={`text-[10px] font-extrabold uppercase tracking-widest px-3 block mb-2 ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}>
            Visão Geral
          </span>
          <div className="space-y-1">
            <button
              onClick={() => handleSelectNav('dashboard')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition ${getNavBtnClass(currentNav === 'dashboard')}`}
            >
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard Executivo</span>
              </div>
              <ChevronRight className={`w-3.5 h-3.5 ${currentNav === 'dashboard' ? 'text-white' : isDark ? 'text-slate-400' : 'text-slate-400'}`} />
            </button>
          </div>
        </div>

        {/* Seção: Carteira por Categoria */}
        <div>
          <span className={`text-[10px] font-extrabold uppercase tracking-widest px-3 block mb-2 ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}>
            Carteira de Contratos
          </span>
          <div className="space-y-1">
            {/* Todos os Contratos */}
            <button
              onClick={() => handleSelectNav('all')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${getNavBtnClass(currentNav === 'all')}`}
            >
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4" />
                <span>Todos os Contratos</span>
              </div>
              <span className={`text-[11px] font-bold px-2 py-0.2 rounded-full ${getBadgeClass(currentNav === 'all')}`}>
                {totalContracts}
              </span>
            </button>

            {/* Trabalho CLT / PJ */}
            {canAccessNavCategory(currentUser, 'trabalho') && (
              <button
                onClick={() => handleSelectNav('trabalho')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${getNavBtnClass(currentNav === 'trabalho')}`}
              >
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4" />
                  <span>Trabalho (CLT &amp; PJ)</span>
                </div>
              </button>
            )}

            {/* Aluguéis */}
            {canAccessNavCategory(currentUser, 'aluguel') && (
              <button
                onClick={() => handleSelectNav('aluguel')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${getNavBtnClass(currentNav === 'aluguel')}`}
              >
                <div className="flex items-center gap-2.5">
                  <Building className="w-4 h-4" />
                  <span>Locações &amp; Imóveis</span>
                </div>
              </button>
            )}

            {/* Temporários */}
            {canAccessNavCategory(currentUser, 'temporario') && (
              <button
                onClick={() => handleSelectNav('temporario')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${getNavBtnClass(currentNav === 'temporario')}`}
              >
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4" />
                  <span>Trabalho Temporário</span>
                </div>
              </button>
            )}

            {/* Serviços e Outros */}
            {canAccessNavCategory(currentUser, 'servicos') && (
              <button
                onClick={() => handleSelectNav('servicos')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${getNavBtnClass(currentNav === 'servicos')}`}
              >
                <div className="flex items-center gap-2.5">
                  <Briefcase className="w-4 h-4" />
                  <span>Prestação de Serviços</span>
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Seção: Compliance & Riscos */}
        <div>
          <span className={`text-[10px] font-extrabold uppercase tracking-widest px-3 block mb-2 ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}>
            Auditoria &amp; Riscos
          </span>
          <div className="space-y-1">
            {/* Próximos do Vencimento */}
            <button
              onClick={() => handleSelectNav('vencendo')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${getNavBtnClass(currentNav === 'vencendo')}`}
            >
              <div className="flex items-center gap-2.5">
                <CalendarClock className={`w-4 h-4 ${currentNav === 'vencendo' ? 'text-white' : 'text-[#FE5301]'}`} />
                <span>A Vencer (&le; 30 dias)</span>
              </div>
              {expiringCount > 0 && (
                <span className={`text-[11px] font-black px-2 py-0.2 rounded-full ${
                  currentNav === 'vencendo' 
                    ? 'bg-black/30 text-white' 
                    : 'bg-[#FE5301]/15 text-[#FE5301] border border-[#FE5301]/30'
                }`}>
                  {expiringCount}
                </span>
              )}
            </button>

            {/* Fora de Padrão */}
            <button
              onClick={() => handleSelectNav('anomalias')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${getNavBtnClass(currentNav === 'anomalias')}`}
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle className={`w-4 h-4 ${currentNav === 'anomalias' ? 'text-white' : 'text-[#E5484D]'}`} />
                <span>Fora do Padrão</span>
              </div>
              {anomaliesCount > 0 && (
                <span className={`text-[11px] font-black px-2 py-0.2 rounded-full ${
                  currentNav === 'anomalias' 
                    ? 'bg-black/30 text-white' 
                    : 'bg-[#E5484D]/15 text-[#E5484D] border border-[#E5484D]/30'
                }`}>
                  {anomaliesCount}
                </span>
              )}
            </button>

            {/* Vencidos */}
            <button
              onClick={() => handleSelectNav('vencidos')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${getNavBtnClass(currentNav === 'vencidos')}`}
            >
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-4 h-4" />
                <span>Contratos Vencidos</span>
              </div>
              {expiredCount > 0 && (
                <span className={`text-[11px] font-black px-2 py-0.2 rounded-full ${getBadgeClass(currentNav === 'vencidos')}`}>
                  {expiredCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Seção: Administração (Apenas Perfil Admin / Diretor Jurídico) */}
        {isUserAdmin(currentUser) && (
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest px-3 block mb-2 text-[#FE5301]">
              Administração
            </span>
            <div className="space-y-1">
              <button
                onClick={() => handleSelectNav('empresas')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${getNavBtnClass(currentNav === 'empresas')}`}
              >
                <div className="flex items-center gap-2.5">
                  <Building2 className={`w-4 h-4 ${currentNav === 'empresas' ? 'text-white' : 'text-[#FE5301]'}`} />
                  <span>Empresas &amp; Filiais</span>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 ${currentNav === 'empresas' ? 'text-white' : isDark ? 'text-slate-500' : 'text-slate-400'}`} />
              </button>

              <button
                onClick={() => handleSelectNav('usuarios')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${getNavBtnClass(currentNav === 'usuarios')}`}
              >
                <div className="flex items-center gap-2.5">
                  <UserCog className={`w-4 h-4 ${currentNav === 'usuarios' ? 'text-white' : 'text-[#FE5301]'}`} />
                  <span>Gestão de Usuários</span>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 ${currentNav === 'usuarios' ? 'text-white' : isDark ? 'text-slate-500' : 'text-slate-400'}`} />
              </button>
            </div>
          </div>
        )}

        {/* Amostras */}
        <div className="pt-2">
          <button
            onClick={() => {
              onCloseMobile?.();
              onResetData();
            }}
            className={`w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs transition ${
              isDark 
                ? 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]' 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#FE5301]" />
            <span>Recarregar Amostras Demo</span>
          </button>
        </div>
      </div>

      {/* 4. Footer User Info with Logout */}
      <div className={`p-3.5 pb-safe border-t flex items-center justify-between gap-2 transition-colors ${
        isDark ? 'border-white/[0.08] bg-[#08090C]' : 'border-slate-200 bg-slate-50'
      }`}>
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#FE5301] to-[#FF7A33] border border-[#FE5301]/30 flex items-center justify-center text-white font-black text-xs shrink-0 shadow-md shadow-[#FE5301]/20">
            {currentUser?.avatarInitials || 'RF'}
          </div>
          <div className="overflow-hidden">
            <div className={`font-bold text-xs truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {currentUser?.name || 'Usuário'}
            </div>
            <div className={`text-[10px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {currentUser?.role || 'Perfil'}
            </div>
          </div>
        </div>

        {onLogout && (
          <button
            onClick={() => {
              onCloseMobile?.();
              onLogout();
            }}
            title="Encerrar sessão"
            className="p-2 rounded-lg text-slate-400 hover:text-[#E5484D] hover:bg-[#E5484D]/10 transition shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      {sidebarContent(false)}

      {/* Mobile / Tablet Slide-Over Drawer */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full animate-in slide-in-from-left duration-200">
            {sidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
};

