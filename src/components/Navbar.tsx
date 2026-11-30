'use client';

import React from 'react';
import { FileText, PlusCircle, Bell, RefreshCw, Shield, Sparkles } from 'lucide-react';

interface NavbarProps {
  currentTab: 'dashboard' | 'contracts' | 'alerts';
  onSelectTab: (tab: 'dashboard' | 'contracts' | 'alerts') => void;
  onOpenUploadModal: () => void;
  onResetData: () => void;
  urgentAlertsCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  onOpenUploadModal,
  onResetData,
  urgentAlertsCount
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#0B0D13]/90 border-b border-white/[0.08] text-white backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        {/* Brand Collab */}
        <div className="flex items-center gap-3.5 cursor-pointer" onClick={() => onSelectTab('dashboard')}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D6AE3A] to-[#8A6900] flex items-center justify-center shadow-lg shadow-[#C09100]/20 border border-[#D6AE3A]/30">
            <Shield className="w-5 h-5 text-black" strokeWidth={2.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg tracking-tight text-white">
                COLLAB<span className="text-[#D6AE3A]">DOCS</span>
              </span>
              <span className="text-[10px] font-bold bg-[#C09100]/15 text-[#D6AE3A] border border-[#C09100]/30 px-2 py-0.5 rounded-full uppercase tracking-widest">
                CLM ENTERPRISE
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">
              Gestão Ativa &amp; Auditoria de Contratos
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1.5 bg-[#141722] p-1.5 rounded-xl border border-white/[0.08]">
          <button
            onClick={() => onSelectTab('dashboard')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              currentTab === 'dashboard'
                ? 'bg-[#C09100] text-black shadow-md shadow-[#C09100]/25'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            Dashboard Executivo
          </button>

          <button
            onClick={() => onSelectTab('contracts')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              currentTab === 'contracts'
                ? 'bg-[#C09100] text-black shadow-md shadow-[#C09100]/25'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            Carteira de Contratos
          </button>

          <button
            onClick={() => onSelectTab('alerts')}
            className={`relative px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
              currentTab === 'alerts'
                ? 'bg-[#C09100] text-black shadow-md shadow-[#C09100]/25'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Bell className={`w-3.5 h-3.5 ${currentTab === 'alerts' ? 'text-black' : 'text-[#D6AE3A]'}`} />
            <span>Radar de Alertas</span>
            {urgentAlertsCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                currentTab === 'alerts'
                  ? 'bg-black text-[#D6AE3A]'
                  : 'bg-[#E5484D] text-white animate-pulse'
              }`}>
                {urgentAlertsCount}
              </span>
            )}
          </button>
        </nav>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={onResetData}
            title="Restaurar dados de demonstração"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white px-3 py-2 rounded-xl border border-white/[0.08] hover:border-white/20 bg-[#141722] transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
            <span>Amostras</span>
          </button>

          <button
            onClick={onOpenUploadModal}
            className="inline-flex items-center gap-2 bg-[#C09100] hover:bg-[#D6AE3A] active:scale-[0.98] text-black text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-lg shadow-[#C09100]/20 transition"
          >
            <PlusCircle className="w-4 h-4 text-black" strokeWidth={2.5} />
            <span>Importar Contrato</span>
          </button>
        </div>
      </div>
    </header>
  );
};
