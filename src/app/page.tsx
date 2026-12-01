'use client';

import React, { useState, useEffect } from 'react';
import { Contract, DashboardMetrics } from '@/types/contract';
import { AuthSession } from '@/types/auth';
import { getStoredSession, clearSession } from '@/lib/authService';
import { 
  getStoredContracts, 
  saveContracts, 
  addContract, 
  deleteContract, 
  resetToDefaults, 
  computeDashboardMetrics 
} from '@/lib/storage';
import { INITIAL_CONTRACTS } from '@/lib/mockData';
import { Sidebar, NavItemKey } from '@/components/Sidebar';
import { TopHeader } from '@/components/TopHeader';
import { DashboardView } from '@/components/DashboardView';
import { ContractsTableView } from '@/components/ContractsTableView';
import { ContractUploadModal } from '@/components/ContractUploadModal';
import { ContractDetailModal } from '@/components/ContractDetailModal';
import { LoginView } from '@/components/LoginView';
import { UsersManagementView } from '@/components/UsersManagementView';
import { useTheme } from '@/contexts/ThemeContext';

export default function Home() {
  const { isDark } = useTheme();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [contracts, setContracts] = useState<Contract[]>(INITIAL_CONTRACTS);
  const [currentNav, setCurrentNav] = useState<NavItemKey>('dashboard');
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  // Sync session and contracts from localStorage and SQLite database
  useEffect(() => {
    const existingSession = getStoredSession();
    if (existingSession) {
      setSession(existingSession);
    }

    const loadedContracts = getStoredContracts();
    if (loadedContracts && loadedContracts.length > 0) {
      setContracts(loadedContracts);
    }

    // Sincronizar com o banco de dados SQLite persistente
    fetch('/api/contracts')
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.contracts) && data.contracts.length > 0) {
          setContracts(data.contracts);
          saveContracts(data.contracts);
        }
      })
      .catch(err => console.warn('Sync de contratos com banco SQLite:', err));
  }, []);

  const handleLogout = () => {
    if (confirm('Deseja realmente encerrar sua sessão?')) {
      clearSession();
      setSession(null);
    }
  };

  const metrics: DashboardMetrics = computeDashboardMetrics(contracts);

  // Contadores para o menu lateral
  const expiringCount = contracts.filter(c => c.status === 'proximo_vencimento').length;
  const anomaliesCount = contracts.filter(c => c.anomalias && c.anomalias.length > 0).length;
  const expiredCount = contracts.filter(c => c.status === 'vencido').length;
  const urgentAlertsCount = contracts.filter(
    c => c.status === 'vencido' || c.status === 'proximo_vencimento' || (c.anomalias && c.anomalias.length > 0)
  ).length;

  const handleSaveNewContract = (newContract: Contract) => {
    // 1. Atualizar state e localStorage para resposta instantânea
    const updated = addContract(newContract);
    setContracts(updated);
    setSelectedContract(newContract);

    // 2. Persistir no banco de dados SQLite
    fetch('/api/contracts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contract: newContract })
    }).catch(err => console.warn('Erro ao persistir contrato no banco SQLite:', err));
  };

  const handleDeleteContract = (id: string) => {
    // 1. Atualizar state e localStorage para resposta instantânea
    const updated = deleteContract(id);
    setContracts(updated);

    // 2. Excluir no banco de dados SQLite
    fetch(`/api/contracts/${id}`, {
      method: 'DELETE'
    }).catch(err => console.warn('Erro ao remover contrato do banco SQLite:', err));
  };

  const handleResetData = () => {
    if (confirm('Deseja recarregar os contratos de exemplo do sistema?')) {
      const reset = resetToDefaults();
      setContracts(reset);
    }
  };

  // Mapeamento de filtros com base no item selecionado no menu à esquerda
  const getTableFilters = (): { initialFilter: string; initialType: string } => {
    switch (currentNav) {
      case 'trabalho':
        return { initialFilter: 'all', initialType: 'trabalho' };
      case 'aluguel':
        return { initialFilter: 'all', initialType: 'aluguel' };
      case 'temporario':
        return { initialFilter: 'all', initialType: 'temporario' };
      case 'servicos':
        return { initialFilter: 'all', initialType: 'prestacao_servicos' };
      case 'vencendo':
        return { initialFilter: 'proximo_vencimento', initialType: 'all' };
      case 'anomalias':
        return { initialFilter: 'anomalias', initialType: 'all' };
      case 'vencidos':
        return { initialFilter: 'vencido', initialType: 'all' };
      default:
        return { initialFilter: 'all', initialType: 'all' };
    }
  };

  const tableFilters = getTableFilters();

  // Se não estiver logado, exibe a tela de login
  if (!session) {
    return <LoginView onLoginSuccess={(newSession) => setSession(newSession)} />;
  }

  return (
    <div className={`min-h-screen flex selection:bg-[#FE5301] selection:text-white transition-colors duration-150 ${
      isDark ? 'bg-[#08090C] text-slate-100' : 'bg-[#F4F6F9] text-slate-800'
    }`}>
      {/* 1. PAINEL / MENU LATERAL À ESQUERDA */}
      <Sidebar
        currentNav={currentNav}
        onSelectNav={(key) => setCurrentNav(key)}
        onOpenUpload={() => setIsUploadModalOpen(true)}
        onResetData={handleResetData}
        totalContracts={contracts.length}
        expiringCount={expiringCount}
        anomaliesCount={anomaliesCount}
        expiredCount={expiredCount}
        currentUser={session.user}
        onLogout={handleLogout}
      />

      {/* 2. ÁREA FUNCIONAL / CONTEÚDO À DIREITA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header do Portal */}
        <TopHeader
          currentNav={currentNav}
          onOpenUpload={() => setIsUploadModalOpen(true)}
          onSelectNav={(nav) => setCurrentNav(nav)}
          urgentAlertsCount={urgentAlertsCount}
          currentUser={session.user}
          onLogout={handleLogout}
        />

        {/* Conteúdo Dinâmico */}
        <main className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {currentNav === 'usuarios' ? (
            <UsersManagementView
              currentUser={session.user}
              onCurrentUserUpdated={(updatedUser) =>
                setSession(prev => (prev ? { ...prev, user: updatedUser } : prev))
              }
            />
          ) : currentNav === 'dashboard' ? (
            <DashboardView
              metrics={metrics}
              contracts={contracts}
              onSelectContract={(contract) => setSelectedContract(contract)}
              onOpenUpload={() => setIsUploadModalOpen(true)}
              onNavigateToContracts={(filter) => {
                if (filter === 'proximo_vencimento') setCurrentNav('vencendo');
                else if (filter === 'anomalias') setCurrentNav('anomalias');
                else if (filter === 'vencido') setCurrentNav('vencidos');
                else setCurrentNav('all');
              }}
            />
          ) : (
            <ContractsTableView
              contracts={contracts}
              onSelectContract={(contract) => setSelectedContract(contract)}
              onDeleteContract={handleDeleteContract}
              initialFilter={tableFilters.initialFilter}
              initialType={tableFilters.initialType}
            />
          )}
        </main>

        {/* Rodapé Corporativo */}
        <footer className={`border-t px-6 sm:px-8 py-4 text-xs flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0 transition-colors ${
          isDark 
            ? 'border-white/[0.06] bg-[#0A0C12] text-slate-500' 
            : 'border-slate-200 bg-white text-slate-600'
        }`}>
          <div className="flex items-center gap-2">
            <span className={`font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>COLLAB<span className="text-[#FE5301]">DOCS</span></span>
            <span>•</span>
            <span>Portal de Gestão &amp; Auditoria de Contratos</span>
          </div>
          <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Grupo Collab • Capital de Dono
          </div>
        </footer>
      </div>

      {/* MODAL 1: Importação e Leitura Automática */}
      <ContractUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSaveContract={handleSaveNewContract}
      />

      {/* MODAL 2: Ficha Detalhada & Auditoria Jurídica */}
      <ContractDetailModal
        contract={selectedContract}
        onClose={() => setSelectedContract(null)}
      />
    </div>
  );
}
