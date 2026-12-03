'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Contract, DashboardMetrics } from '@/types/contract';
import { Company } from '@/types/company';
import { AuthSession } from '@/types/auth';
import { getStoredSession, clearSession, updateSessionUser } from '@/lib/authService';
import {
  filterContractsForUser,
  filterCompaniesForUser,
  getAllowedContractTypesForUser,
  canImportContracts,
  canEditContracts,
  canDeleteContracts,
  hasAllCompaniesAccess
} from '@/lib/accessControl';
import { 
  getStoredContracts, 
  saveContracts, 
  addContract, 
  updateContract,
  deleteContract, 
  resetToDefaults, 
  computeDashboardMetrics 
} from '@/lib/storage';
import { INITIAL_CONTRACTS } from '@/lib/mockData';
import { Sidebar, NavItemKey } from '@/components/Sidebar';
import { TopHeader } from '@/components/TopHeader';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { DashboardView } from '@/components/DashboardView';
import { ContractsTableView } from '@/components/ContractsTableView';
import { ContractUploadModal } from '@/components/ContractUploadModal';
import { ContractDetailModal } from '@/components/ContractDetailModal';
import { LoginView } from '@/components/LoginView';
import { UsersManagementView } from '@/components/UsersManagementView';
import { CompaniesManagementView } from '@/components/CompaniesManagementView';
import { useTheme } from '@/contexts/ThemeContext';

export default function Home() {
  const { isDark } = useTheme();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [contracts, setContracts] = useState<Contract[]>(INITIAL_CONTRACTS);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isLoadingCompanies, setIsLoadingCompanies] = useState(false);
  const [currentNav, setCurrentNav] = useState<NavItemKey>('dashboard');
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState<string>('all');
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const loadCompanies = useCallback(async () => {
    setIsLoadingCompanies(true);
    try {
      const res = await fetch('/api/companies', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.companies)) {
        setCompanies(data.companies);
      }
    } catch (err) {
      console.warn('Erro ao carregar empresas/filiais:', err);
    } finally {
      setIsLoadingCompanies(false);
    }
  }, []);

  const loadContractsFromServer = useCallback(async () => {
    try {
      const res = await fetch('/api/contracts', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.contracts)) {
        setContracts(data.contracts);
        saveContracts(data.contracts);
      }
    } catch (err) {
      console.warn('Sync de contratos com banco:', err);
    }
  }, []);

  // Sync session, user permissions, companies and contracts
  useEffect(() => {
    const existingSession = getStoredSession();
    if (existingSession) {
      setSession(existingSession);
      // Revalidar permissões e perfil do usuário direto no banco
      fetch(`/api/users/${existingSession.user.id}`, { cache: 'no-store' })
        .then(res => res.json())
        .then(data => {
          if (data?.success && data.user) {
            if (data.user.status !== 'ativo') {
              clearSession();
              setSession(null);
            } else {
              updateSessionUser(data.user);
              setSession(prev => (prev ? { ...prev, user: data.user } : prev));
            }
          }
        })
        .catch(() => {
          // manter sessão atual se offline
        });
    }

    const loadedContracts = getStoredContracts();
    if (loadedContracts && loadedContracts.length > 0) {
      setContracts(loadedContracts);
    }

    loadContractsFromServer();
    loadCompanies();
  }, [loadCompanies, loadContractsFromServer]);

  const handleLogout = () => {
    if (confirm('Deseja realmente encerrar sua sessão?')) {
      clearSession();
      setSession(null);
      setCurrentNav('dashboard');
      setSelectedCompanyFilter('all');
    }
  };

  // Filtragem de empresas e contratos segundo o perfil de acesso do usuário logado
  const visibleCompanies = useMemo(
    () => filterCompaniesForUser(session?.user, companies),
    [session?.user, companies]
  );

  const visibleContracts = useMemo(
    () => filterContractsForUser(session?.user, contracts),
    [session?.user, contracts]
  );

  const allowedContractTypes = useMemo(
    () => getAllowedContractTypesForUser(session?.user),
    [session?.user]
  );

  const metrics: DashboardMetrics = useMemo(
    () => computeDashboardMetrics(visibleContracts),
    [visibleContracts]
  );

  // Contadores para o menu lateral (já respeitando o escopo do usuário)
  const expiringCount = visibleContracts.filter(c => c.status === 'proximo_vencimento').length;
  const anomaliesCount = visibleContracts.filter(c => c.anomalias && c.anomalias.length > 0).length;
  const expiredCount = visibleContracts.filter(c => c.status === 'vencido').length;
  const urgentAlertsCount = visibleContracts.filter(
    c => c.status === 'vencido' || c.status === 'proximo_vencimento' || (c.anomalias && c.anomalias.length > 0)
  ).length;

  const handleSaveNewContract = (newContract: Contract) => {
    const updated = addContract(newContract);
    setContracts(updated);
    setSelectedContract(newContract);

    fetch('/api/contracts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contract: newContract })
    })
      .then(() => loadContractsFromServer())
      .catch(err => console.warn('Erro ao persistir contrato no banco:', err));
  };

  const handleUpdateContract = (updatedContract: Contract) => {
    const updatedList = updateContract(updatedContract);
    setContracts(updatedList);
    setSelectedContract(updatedContract);

    fetch(`/api/contracts/${updatedContract.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contract: updatedContract })
    })
      .then(() => loadContractsFromServer())
      .catch(err => console.warn('Erro ao atualizar contrato no banco:', err));
  };

  const handleDeleteContract = (id: string) => {
    const updated = deleteContract(id);
    setContracts(updated);

    fetch(`/api/contracts/${id}`, {
      method: 'DELETE'
    }).catch(err => console.warn('Erro ao remover contrato do banco:', err));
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
    return (
      <LoginView
        onLoginSuccess={(newSession) => {
          setSession(newSession);
          loadContractsFromServer();
          loadCompanies();
        }}
      />
    );
  }

  const userCanImport = canImportContracts(session.user);
  const userCanEdit = canEditContracts(session.user);
  const userCanDelete = canDeleteContracts(session.user);

  return (
    <div className={`min-h-screen flex selection:bg-[#FE5301] selection:text-white transition-colors duration-150 ${
      isDark ? 'bg-[#08090C] text-slate-100' : 'bg-[#F4F6F9] text-slate-800'
    }`}>
      {/* 1. PAINEL / MENU LATERAL À ESQUERDA (Fixo no Desktop / Drawer no Mobile) */}
      <Sidebar
        currentNav={currentNav}
        onSelectNav={(key) => {
          setCurrentNav(key);
          if (key !== 'all') {
            setSelectedCompanyFilter('all');
          }
        }}
        onOpenUpload={() => setIsUploadModalOpen(true)}
        onResetData={handleResetData}
        totalContracts={visibleContracts.length}
        expiringCount={expiringCount}
        anomaliesCount={anomaliesCount}
        expiredCount={expiredCount}
        currentUser={session.user}
        onLogout={handleLogout}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* 2. ÁREA FUNCIONAL / CONTEÚDO À DIREITA */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header do Portal */}
        <TopHeader
          currentNav={currentNav}
          onOpenUpload={() => setIsUploadModalOpen(true)}
          onSelectNav={(nav) => setCurrentNav(nav)}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          urgentAlertsCount={urgentAlertsCount}
          currentUser={session.user}
          onLogout={handleLogout}
        />

        {/* Conteúdo Dinâmico */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 space-y-5 sm:space-y-6">
          {currentNav === 'empresas' ? (
            <CompaniesManagementView
              currentUser={session.user}
              companies={companies}
              contracts={contracts}
              isLoading={isLoadingCompanies}
              onRefreshCompanies={async () => {
                await loadCompanies();
                await loadContractsFromServer();
              }}
            />
          ) : currentNav === 'usuarios' ? (
            <UsersManagementView
              currentUser={session.user}
              companies={companies}
              onCurrentUserUpdated={(updatedUser) =>
                setSession(prev => (prev ? { ...prev, user: updatedUser } : prev))
              }
            />
          ) : currentNav === 'dashboard' ? (
            <DashboardView
              metrics={metrics}
              contracts={visibleContracts}
              companies={visibleCompanies}
              canImport={userCanImport}
              onSelectContract={(contract) => setSelectedContract(contract)}
              onOpenUpload={() => setIsUploadModalOpen(true)}
              onNavigateToContracts={(filter, companyId) => {
                setSelectedCompanyFilter(companyId || 'all');
                if (filter === 'proximo_vencimento') setCurrentNav('vencendo');
                else if (filter === 'anomalias') setCurrentNav('anomalias');
                else if (filter === 'vencido') setCurrentNav('vencidos');
                else setCurrentNav('all');
              }}
            />
          ) : (
            <ContractsTableView
              contracts={visibleContracts}
              companies={visibleCompanies}
              onSelectContract={(contract) => setSelectedContract(contract)}
              onDeleteContract={handleDeleteContract}
              initialFilter={tableFilters.initialFilter}
              initialType={tableFilters.initialType}
              initialCompanyId={selectedCompanyFilter}
              allowedContractTypes={allowedContractTypes}
              canDelete={userCanDelete}
            />
          )}
        </main>

        {/* Rodapé Corporativo (Desktop) */}
        <footer className={`hidden lg:flex border-t px-6 sm:px-8 py-4 text-xs flex-col sm:flex-row items-center justify-between gap-2 shrink-0 transition-colors ${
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

      {/* BARRA INFERIOR MOBILE (App-Like Navigation) */}
      <MobileBottomNav
        currentNav={currentNav}
        onSelectNav={(key) => {
          setCurrentNav(key);
          if (key !== 'all') {
            setSelectedCompanyFilter('all');
          }
        }}
        onOpenUpload={() => setIsUploadModalOpen(true)}
        onOpenMenu={() => setIsMobileMenuOpen(true)}
        urgentAlertsCount={urgentAlertsCount}
        canImport={userCanImport}
      />

      {/* MODAL 1: Importação e Leitura Automática */}
      <ContractUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSaveContract={handleSaveNewContract}
        companies={visibleCompanies}
        allowedContractTypes={allowedContractTypes}
        requireCompanySelection={!hasAllCompaniesAccess(session.user)}
      />

      {/* MODAL 2: Ficha Detalhada & Auditoria Jurídica */}
      <ContractDetailModal
        contract={selectedContract}
        onClose={() => setSelectedContract(null)}
        onUpdateContract={handleUpdateContract}
        companies={visibleCompanies}
        canEdit={userCanEdit}
      />
    </div>
  );
}
