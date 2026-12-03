'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { User, isUserAdmin } from '@/types/auth';
import { Company, CompanyUnitType } from '@/types/company';
import { Contract } from '@/types/contract';
import { useTheme } from '@/contexts/ThemeContext';
import { CompanyFormModal } from './CompanyFormModal';
import {
  Building2,
  PlusCircle,
  Search,
  MapPin,
  Edit3,
  Trash2,
  RefreshCw,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Landmark
} from 'lucide-react';

interface CompaniesManagementViewProps {
  currentUser: User | null;
  companies: Company[];
  contracts: Contract[];
  isLoading: boolean;
  onRefreshCompanies: () => Promise<void>;
}

export const CompaniesManagementView: React.FC<CompaniesManagementViewProps> = ({
  currentUser,
  companies,
  contracts,
  isLoading,
  onRefreshCompanies
}) => {
  const { isDark } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUnitType, setSelectedUnitType] = useState<'all' | 'matriz' | 'filial'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [companyToEdit, setCompanyToEdit] = useState<Company | null>(null);
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setAlertMessage({ type, text });
    setTimeout(() => setAlertMessage(null), 4500);
  }, []);

  const contractCountByCompany = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of contracts) {
      if (c.companyId) {
        map.set(c.companyId, (map.get(c.companyId) || 0) + 1);
      }
    }
    return map;
  }, [contracts]);

  const filteredCompanies = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();
    return companies.filter(comp => {
      const matchSearch =
        !search ||
        comp.razaoSocial.toLowerCase().includes(search) ||
        (comp.nomeFantasia && comp.nomeFantasia.toLowerCase().includes(search)) ||
        comp.cnpj.includes(search) ||
        comp.endereco.toLowerCase().includes(search);
      const matchType = selectedUnitType === 'all' || comp.tipoUnidade === selectedUnitType;
      return matchSearch && matchType;
    });
  }, [companies, searchTerm, selectedUnitType]);

  const stats = useMemo(() => {
    const total = companies.length;
    const matrizes = companies.filter(c => c.tipoUnidade === 'matriz').length;
    const filiais = companies.filter(c => c.tipoUnidade === 'filial').length;
    const vinculados = contracts.filter(c => Boolean(c.companyId)).length;
    return { total, matrizes, filiais, vinculados };
  }, [companies, contracts]);

  if (!isUserAdmin(currentUser)) {
    return (
      <div className={`border border-[#E5484D]/30 rounded-2xl p-10 text-center max-w-xl mx-auto my-12 ${
        isDark ? 'bg-[#12141D]' : 'bg-white shadow-sm'
      }`}>
        <ShieldAlert className="w-14 h-14 text-[#E5484D] mx-auto mb-4" />
        <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
          Acesso Restrito ao Perfil Administrador
        </h2>
        <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          Apenas Administradores e Diretores Jurídicos podem cadastrar ou alterar Empresas e Filiais.
        </p>
      </div>
    );
  }

  const handleOpenCreate = () => {
    setCompanyToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (company: Company) => {
    setCompanyToEdit(company);
    setIsModalOpen(true);
  };

  const handleSaveCompany = async (data: {
    cnpj: string;
    razaoSocial: string;
    nomeFantasia?: string;
    endereco: string;
    tipoUnidade: CompanyUnitType;
    status: 'ativo' | 'inativo';
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const url = companyToEdit ? `/api/companies/${companyToEdit.id}` : '/api/companies';
      const method = companyToEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const json = await res.json();

      if (res.ok && json.success) {
        await onRefreshCompanies();
        showToast(
          'success',
          companyToEdit
            ? `Empresa "${data.razaoSocial}" atualizada com sucesso!`
            : `Empresa "${data.razaoSocial}" cadastrada com sucesso!`
        );
        return { success: true };
      }

      return { success: false, error: json.error || 'Erro ao gravar empresa no banco de dados.' };
    } catch {
      return { success: false, error: 'Falha de comunicação com o banco de dados.' };
    }
  };

  const handleDeleteCompany = async (company: Company) => {
    const linkedCount = contractCountByCompany.get(company.id) || 0;
    const warningText =
      linkedCount > 0
        ? `\n\nAtenção: ${linkedCount} contrato(s) vinculado(s) ficarão sem empresa associada.`
        : '';

    if (
      !window.confirm(
        `Deseja remover "${company.razaoSocial}" (CNPJ ${company.cnpj})?${warningText}`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/companies/${company.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (res.ok && json.success) {
        await onRefreshCompanies();
        showToast('success', `Empresa "${company.razaoSocial}" removida do banco de dados.`);
      } else {
        showToast('error', json.error || 'Erro ao remover empresa.');
      }
    } catch {
      showToast('error', 'Falha de comunicação ao remover empresa.');
    }
  };

  return (
    <div className="space-y-6">
      {alertMessage && (
        <div
          className={`flex items-center justify-between p-4 rounded-xl border ${
            alertMessage.type === 'success'
              ? isDark
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : isDark
                ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                : 'bg-rose-50 border-rose-300 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-3">
            {alertMessage.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
            )}
            <span className="text-xs font-semibold">{alertMessage.text}</span>
          </div>
          <button onClick={() => setAlertMessage(null)} className="text-xs font-bold underline opacity-75 hover:opacity-100">
            Fechar
          </button>
        </div>
      )}

      {/* Header */}
      <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl border shadow-xl transition-colors ${
        isDark ? 'bg-[#12141D] border-white/[0.08]' : 'bg-white border-slate-200'
      }`}>
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[#FE5301]/10 rounded-xl border border-[#FE5301]/30">
              <Building2 className="w-5 h-5 text-[#FE5301]" />
            </div>
            <h2 className={`text-lg font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Cadastro de Empresas &amp; Filiais
            </h2>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Cadastre CNPJ, Razão Social e Endereço das unidades do grupo para vincular contratos automaticamente e segmentar permissões.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onRefreshCompanies}
            disabled={isLoading}
            className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition ${
              isDark
                ? 'border-white/[0.08] hover:border-white/20 bg-white/[0.03] text-slate-300 hover:text-white'
                : 'border-slate-200 hover:border-slate-300 bg-slate-50 text-slate-700 hover:text-slate-900'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#FE5301] ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Atualizar</span>
          </button>

          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 bg-[#FE5301] hover:bg-[#FF6A1A] active:scale-[0.98] text-white text-xs font-black px-4 py-2.5 rounded-xl shadow-lg shadow-[#FE5301]/25 transition"
          >
            <PlusCircle className="w-4 h-4 text-white" strokeWidth={2.5} />
            <span>Nova Empresa / Filial</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#12141D] border-white/[0.06]' : 'bg-white border-slate-200 shadow-xs'}`}>
          <div className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Unidades Cadastradas
          </div>
          <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.total}</div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#12141D] border-white/[0.06]' : 'bg-white border-slate-200 shadow-xs'}`}>
          <div className="text-[11px] font-bold text-[#FE5301] uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5" />
            <span>Matrizes</span>
          </div>
          <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.matrizes}</div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#12141D] border-white/[0.06]' : 'bg-white border-slate-200 shadow-xs'}`}>
          <div className="text-[11px] font-bold text-blue-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            <span>Filiais</span>
          </div>
          <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.filiais}</div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#12141D] border-white/[0.06]' : 'bg-white border-slate-200 shadow-xs'}`}>
          <div className="text-[11px] font-bold text-emerald-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            <span>Contratos Vinculados</span>
          </div>
          <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.vinculados}</div>
        </div>
      </div>

      {/* Filters */}
      <div className={`p-4 rounded-xl border flex flex-col md:flex-row gap-3 items-center justify-between ${
        isDark ? 'bg-[#12141D] border-white/[0.08]' : 'bg-white border-slate-200 shadow-xs'
      }`}>
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por CNPJ, Razão Social, Nome Fantasia ou Endereço..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full pl-9 pr-4 py-2 border rounded-xl text-xs outline-none transition ${
              isDark
                ? 'bg-[#08090C] border-white/[0.08] focus:border-[#FE5301] text-white placeholder-slate-500'
                : 'bg-slate-50 border-slate-200 focus:border-[#FE5301] text-slate-900 placeholder-slate-400'
            }`}
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={selectedUnitType}
            onChange={(e) => setSelectedUnitType(e.target.value as 'all' | 'matriz' | 'filial')}
            className={`border text-xs rounded-xl px-3 py-2 outline-none focus:border-[#FE5301] transition ${
              isDark
                ? 'bg-[#08090C] border-white/[0.08] text-slate-200'
                : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}
          >
            <option value="all">Todas as Unidades</option>
            <option value="matriz">Apenas Matriz</option>
            <option value="filial">Apenas Filiais</option>
          </select>

          <span className={`text-[11px] font-semibold hidden sm:inline ml-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {filteredCompanies.length} de {companies.length}
          </span>
        </div>
      </div>

      {/* Mobile Cards (< md) + Desktop Table (>= md) */}
      <div className={`border rounded-2xl overflow-hidden shadow-xl ${
        isDark ? 'bg-[#12141D] border-white/[0.08]' : 'bg-white border-slate-200'
      }`}>
        <div className={`md:hidden divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-100'}`}>
          {filteredCompanies.length === 0 ? (
            <div className="py-12 px-4 text-center text-slate-400">
              <Building2 className="w-10 h-10 text-[#FE5301] mx-auto mb-2 opacity-60" />
              <p className={`text-sm font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                Nenhuma empresa ou filial cadastrada
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Toque em &quot;Nova Empresa / Filial&quot; para cadastrar CNPJ, Razão Social e Endereço.
              </p>
            </div>
          ) : (
            filteredCompanies.map((comp) => {
              const linkedCount = contractCountByCompany.get(comp.id) || 0;
              return (
                <div key={comp.id} className="p-4 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md ${
                          comp.tipoUnidade === 'matriz'
                            ? 'bg-[#FE5301]/15 text-[#FE5301] border border-[#FE5301]/30'
                            : 'bg-blue-500/15 text-blue-500 border border-blue-500/30'
                        }`}>
                          {comp.tipoUnidade === 'matriz' ? 'Matriz' : 'Filial'}
                        </span>
                        {comp.status === 'ativo' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                            Ativa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-500/15 text-slate-500 border border-slate-500/30">
                            Inativa
                          </span>
                        )}
                      </div>
                      <div className={`font-extrabold text-sm leading-snug ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {comp.razaoSocial}
                      </div>
                      {comp.nomeFantasia && (
                        <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {comp.nomeFantasia}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className={`p-3 rounded-xl border space-y-1.5 ${
                    isDark ? 'bg-[#0E1017] border-white/[0.06]' : 'bg-slate-50 border-slate-200/80'
                  }`}>
                    <div className={`font-mono font-bold text-xs ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                      CNPJ: {comp.cnpj}
                    </div>
                    <div className={`flex items-start gap-1.5 text-[11px] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      <MapPin className="w-3.5 h-3.5 text-[#FE5301] shrink-0 mt-0.5" />
                      <span>{comp.endereco}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold ${
                      isDark ? 'bg-white/[0.06] text-white' : 'bg-slate-100 text-slate-800'
                    }`}>
                      <FileText className="w-3.5 h-3.5 text-[#FE5301]" />
                      {linkedCount} contrato(s)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenEdit(comp)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border font-bold text-xs transition ${
                          isDark
                            ? 'bg-white/[0.04] text-slate-200 border-white/[0.08]'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#FE5301]" />
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteCompany(comp)}
                        className={`p-2 rounded-xl border transition ${
                          isDark
                            ? 'bg-white/[0.04] text-rose-400 border-white/[0.08]'
                            : 'bg-rose-50 text-rose-600 border-rose-200'
                        }`}
                        title="Remover empresa/filial"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className={`border-b text-[10px] font-black tracking-wider uppercase ${
                isDark
                  ? 'border-white/[0.08] bg-[#0A0C13] text-slate-400'
                  : 'border-slate-200 bg-slate-50 text-slate-500'
              }`}>
                <th className="py-3.5 px-5">Empresa / Razão Social</th>
                <th className="py-3.5 px-5">CNPJ</th>
                <th className="py-3.5 px-5">Endereço</th>
                <th className="py-3.5 px-5">Contratos</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-white/[0.04]' : 'divide-slate-100'}`}>
              {filteredCompanies.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-400">
                    <Building2 className="w-10 h-10 text-[#FE5301] mx-auto mb-2 opacity-60" />
                    <p className={`text-sm font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                      Nenhuma empresa ou filial cadastrada
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Clique em &quot;Nova Empresa / Filial&quot; para cadastrar o CNPJ, Razão Social e Endereço.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCompanies.map((comp) => {
                  const linkedCount = contractCountByCompany.get(comp.id) || 0;
                  return (
                    <tr
                      key={comp.id}
                      className={`transition ${isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50'}`}
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-start gap-2.5">
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md mt-0.5 shrink-0 ${
                            comp.tipoUnidade === 'matriz'
                              ? 'bg-[#FE5301]/15 text-[#FE5301] border border-[#FE5301]/30'
                              : 'bg-blue-500/15 text-blue-500 border border-blue-500/30'
                          }`}>
                            {comp.tipoUnidade === 'matriz' ? 'Matriz' : 'Filial'}
                          </span>
                          <div>
                            <div className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                              {comp.razaoSocial}
                            </div>
                            {comp.nomeFantasia && (
                              <div className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                {comp.nomeFantasia}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className={`py-4 px-5 font-mono font-bold whitespace-nowrap ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                        {comp.cnpj}
                      </td>

                      <td className={`py-4 px-5 max-w-[300px] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#FE5301] shrink-0 mt-0.5" />
                          <span className="leading-relaxed">{comp.endereco}</span>
                        </div>
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold ${
                          isDark ? 'bg-white/[0.06] text-white' : 'bg-slate-100 text-slate-800'
                        }`}>
                          <FileText className="w-3.5 h-3.5 text-[#FE5301]" />
                          {linkedCount}
                        </span>
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap">
                        {comp.status === 'ativo' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Ativa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-500/15 text-slate-500 border border-slate-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                            Inativa
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(comp)}
                            title="Editar empresa/filial"
                            className={`p-2 rounded-lg border transition ${
                              isDark
                                ? 'bg-white/[0.04] hover:bg-[#FE5301]/20 hover:text-[#FE5301] text-slate-300 border-white/[0.08] hover:border-[#FE5301]/40'
                                : 'bg-slate-50 hover:bg-[#FE5301]/15 hover:text-[#FE5301] text-slate-600 border-slate-200 hover:border-[#FE5301]/40'
                            }`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteCompany(comp)}
                            title="Remover empresa/filial"
                            className={`p-2 rounded-lg border transition ${
                              isDark
                                ? 'bg-white/[0.04] hover:bg-rose-500/20 hover:text-rose-400 text-slate-300 border-white/[0.08] hover:border-rose-500/40'
                                : 'bg-slate-50 hover:bg-rose-50 hover:text-rose-600 text-slate-500 border-slate-200 hover:border-rose-300'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CompanyFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveCompany}
        companyToEdit={companyToEdit}
      />
    </div>
  );
};
