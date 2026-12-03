'use client';

import React from 'react';
import { NavItemKey } from './Sidebar';
import { useTheme } from '@/contexts/ThemeContext';
import {
  LayoutDashboard,
  FileText,
  Plus,
  Bell,
  Menu,
  AlertTriangle
} from 'lucide-react';

interface MobileBottomNavProps {
  currentNav: NavItemKey;
  onSelectNav: (nav: NavItemKey) => void;
  onOpenUpload: () => void;
  onOpenMenu: () => void;
  urgentAlertsCount: number;
  canImport: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentNav,
  onSelectNav,
  onOpenUpload,
  onOpenMenu,
  urgentAlertsCount,
  canImport
}) => {
  const { isDark } = useTheme();

  const isContractsActive = ['all', 'trabalho', 'aluguel', 'temporario', 'servicos'].includes(currentNav);
  const isAlertsActive = ['vencendo', 'anomalias', 'vencidos'].includes(currentNav);

  const getTabClass = (active: boolean) => {
    if (active) return 'text-[#FE5301] font-black';
    return isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900';
  };

  return (
    <nav
      aria-label="Navegação principal mobile"
      className={`lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t backdrop-blur-xl pb-safe transition-colors ${
        isDark
          ? 'bg-[#0B0D13]/95 border-white/[0.08]'
          : 'bg-white/95 border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]'
      }`}
    >
      <div className="grid grid-cols-5 items-end px-2 pt-1.5 pb-1 max-w-lg mx-auto">
        {/* 1. Início / Dashboard */}
        <button
          type="button"
          onClick={() => onSelectNav('dashboard')}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl active:scale-95 transition ${getTabClass(currentNav === 'dashboard')}`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[10px] leading-none">Início</span>
        </button>

        {/* 2. Contratos */}
        <button
          type="button"
          onClick={() => onSelectNav('all')}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl active:scale-95 transition ${getTabClass(isContractsActive)}`}
        >
          <FileText className="w-5 h-5" />
          <span className="text-[10px] leading-none">Contratos</span>
        </button>

        {/* 3. Ação Central (Importar ou Auditoria) */}
        <div className="flex flex-col items-center justify-center -mt-4">
          {canImport ? (
            <button
              type="button"
              onClick={onOpenUpload}
              aria-label="Importar novo contrato"
              className="w-12 h-12 rounded-2xl bg-[#FE5301] hover:bg-[#FF6A1A] active:scale-95 text-white flex items-center justify-center shadow-lg shadow-[#FE5301]/35 border-2 border-white/20 transition"
            >
              <Plus className="w-6 h-6" strokeWidth={2.75} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectNav('anomalias')}
              aria-label="Auditoria"
              className="w-12 h-12 rounded-2xl bg-[#FE5301] hover:bg-[#FF6A1A] active:scale-95 text-white flex items-center justify-center shadow-lg shadow-[#FE5301]/35 border-2 border-white/20 transition"
            >
              <AlertTriangle className="w-5 h-5" />
            </button>
          )}
          <span className="text-[10px] font-bold text-[#FE5301] mt-1 leading-none">
            {canImport ? 'Importar' : 'Auditoria'}
          </span>
        </div>

        {/* 4. Alertas */}
        <button
          type="button"
          onClick={() => onSelectNav('vencendo')}
          className={`relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl active:scale-95 transition ${getTabClass(isAlertsActive)}`}
        >
          <div className="relative">
            <Bell className="w-5 h-5" />
            {urgentAlertsCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#E5484D] text-white text-[9px] font-black flex items-center justify-center">
                {urgentAlertsCount > 99 ? '99+' : urgentAlertsCount}
              </span>
            )}
          </div>
          <span className="text-[10px] leading-none">Alertas</span>
        </button>

        {/* 5. Menu Completo (Drawer) */}
        <button
          type="button"
          onClick={onOpenMenu}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl active:scale-95 transition ${getTabClass(currentNav === 'empresas' || currentNav === 'usuarios')}`}
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] leading-none">Menu</span>
        </button>
      </div>
    </nav>
  );
};
