'use client';

import React, { useState, useMemo } from 'react';
import { Contract, ContractType } from '@/types/contract';
import { Company, getCompanyDisplayName } from '@/types/company';
import { CONTRACT_TYPE_LABELS, PARTY_ROLE_LABELS } from '@/lib/mockData';
import { ContractAnomalyBadge } from './ContractAnomalyBadge';
import { useTheme } from '@/contexts/ThemeContext';
import { 
  Search, 
  Trash2, 
  Clock, 
  ArrowUpDown,
  Users,
  FileText,
  Building2
} from 'lucide-react';

interface ContractsTableViewProps {
  contracts: Contract[];
  companies?: Company[];
  onSelectContract: (contract: Contract) => void;
  onDeleteContract: (contractId: string) => void;
  initialFilter?: string;
  initialType?: string;
  initialCompanyId?: string;
  allowedContractTypes?: ContractType[];
  canDelete?: boolean;
}

export const ContractsTableView: React.FC<ContractsTableViewProps> = ({
  contracts,
  companies = [],
  onSelectContract,
  onDeleteContract,
  initialFilter = 'all',
  initialType = 'all',
  initialCompanyId = 'all',
  allowedContractTypes,
  canDelete = true
}) => {
  const { isDark } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>(initialType);
  const [selectedStatus, setSelectedStatus] = useState<string>(initialFilter);
  const [selectedCompany, setSelectedCompany] = useState<string>(initialCompanyId);
  const [sortBy, setSortBy] = useState<'validade' | 'valor' | 'titulo'>('validade');

  React.useEffect(() => {
    setSelectedStatus(initialFilter);
    setSelectedType(initialType);
    setSelectedCompany(initialCompanyId);
  }, [initialFilter, initialType, initialCompanyId]);

  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      const search = searchTerm.toLowerCase();
      const matchSearch =
        !searchTerm ||
        c.titulo.toLowerCase().includes(search) ||
        (c.numeroContrato && c.numeroContrato.toLowerCase().includes(search)) ||
        (c.companyName && c.companyName.toLowerCase().includes(search)) ||
        (c.companyCnpj && c.companyCnpj.includes(search)) ||
        c.partes.some(p => p.nome.toLowerCase().includes(search) || p.documento.includes(search));

      let matchCompany = true;
      if (selectedCompany === 'unassigned') {
        matchCompany = !c.companyId;
      } else if (selectedCompany !== 'all') {
        matchCompany = c.companyId === selectedCompany;
      }

      let matchType = true;
      if (selectedType === 'trabalho') {
        matchType = c.tipo === 'trabalho_clt' || c.tipo === 'trabalho_pj';
      } else if (selectedType === 'aluguel') {
        matchType = c.tipo === 'aluguel_comercial' || c.tipo === 'aluguel_residencial';
      } else if (selectedType !== 'all') {
        matchType = c.tipo === selectedType;
      }

      let matchStatus = true;
      if (selectedStatus === 'urgentes') {
        matchStatus = c.status === 'vencido' || c.status === 'proximo_vencimento' || (c.anomalias && c.anomalias.length > 0);
      } else if (selectedStatus === 'anomalias') {
        matchStatus = c.anomalias && c.anomalias.length > 0;
      } else if (selectedStatus !== 'all') {
        matchStatus = c.status === selectedStatus;
      }

      return matchSearch && matchCompany && matchType && matchStatus;
    }).sort((a, b) => {
      if (sortBy === 'validade') {
        const aDays = a.diasParaVencer ?? 9999;
        const bDays = b.diasParaVencer ?? 9999;
        return aDays - bDays;
      } else if (sortBy === 'valor') {
        const aVal = a.valores.valorMensal || 0;
        const bVal = b.valores.valorMensal || 0;
        return bVal - aVal;
      } else {
        return a.titulo.localeCompare(b.titulo);
      }
    });
  }, [contracts, searchTerm, selectedCompany, selectedType, selectedStatus, sortBy]);

  const formatCurrency = (val?: number) => {
    if (!val) return 'Sob consulta';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr || dateStr.toLowerCase() === 'indeterminado') return 'Indeterminado';
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  };

  return (
    <div className={`rounded-2xl sm:rounded-3xl border shadow-xl overflow-hidden transition-colors ${
      isDark ? 'bg-[#12141D] border-white/[0.08]' : 'bg-white border-slate-200'
    }`}>
      {/* Table Controls */}
      <div className={`p-4 sm:p-6 border-b space-y-4 ${isDark ? 'border-white/[0.06]' : 'border-slate-100'}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className={`text-lg font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Carteira Geral de Contratos
            </h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Total de {contracts.length} documentos cadastrados ({filteredContracts.length} exibidos após filtros).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className={`text-xs font-semibold flex items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              <ArrowUpDown className="w-3.5 h-3.5 text-[#FE5301]" />
              <span>Ordenar:</span>
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className={`text-xs border rounded-xl px-3 py-2 font-medium focus:outline-none focus:border-[#FE5301] transition ${
                isDark 
                  ? 'bg-[#191B26] border-white/[0.08] text-white' 
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value="validade">Vencimento mais próximo</option>
              <option value="valor">Maior valor mensal</option>
              <option value="titulo">Ordem alfabética</option>
            </select>
          </div>
        </div>

        {/* Search & Filter Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Buscar por título, empresa, CPF ou CNPJ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full pl-10 pr-3.5 py-2.5 text-xs border rounded-xl focus:outline-none focus:border-[#FE5301] transition ${
                isDark 
                  ? 'bg-[#191B26] border-white/[0.08] text-white placeholder-slate-500' 
                  : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
              }`}
            />
          </div>

          <div>
            <select
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              className={`w-full py-2.5 px-3.5 text-xs border rounded-xl focus:outline-none focus:border-[#FE5301] transition ${
                isDark 
                  ? 'bg-[#191B26] border-white/[0.08] text-white' 
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value="all">Todas as Empresas / Filiais</option>
              {companies.map((comp) => (
                <option key={comp.id} value={comp.id}>
                  {getCompanyDisplayName(comp)} ({comp.cnpj})
                </option>
              ))}
              <option value="unassigned">Sem empresa vinculada</option>
            </select>
          </div>

          <div>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className={`w-full py-2.5 px-3.5 text-xs border rounded-xl focus:outline-none focus:border-[#FE5301] transition ${
                isDark 
                  ? 'bg-[#191B26] border-white/[0.08] text-white' 
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value="all">Todos os Modelos de Contrato</option>
              {Object.entries(CONTRACT_TYPE_LABELS)
                .filter(([key]) => !allowedContractTypes || allowedContractTypes.includes(key as ContractType))
                .map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
            </select>
          </div>

          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className={`w-full py-2.5 px-3.5 text-xs border rounded-xl focus:outline-none focus:border-[#FE5301] transition ${
                isDark 
                  ? 'bg-[#191B26] border-white/[0.08] text-white' 
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value="all">Todos os Status</option>
              <option value="urgentes">⚡ Alertas Urgentes (Vencendo ou Anomalias)</option>
              <option value="proximo_vencimento">⏰ Próximos do Vencimento (&le; 30 dias)</option>
              <option value="anomalias">⚠️ Fora de Padrão (Anomalias Jurídicas)</option>
              <option value="vigente">✅ Vigentes</option>
              <option value="vencido">🚫 Vencidos</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Card View (< lg) */}
      <div className={`lg:hidden divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-100'}`}>
        {filteredContracts.length === 0 ? (
          <div className="text-center py-12 px-4 text-slate-500">
            <FileText className="w-8 h-8 mx-auto mb-2 opacity-50 text-[#FE5301]" />
            <p className={`text-sm font-semibold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Nenhum contrato encontrado com os filtros selecionados.
            </p>
          </div>
        ) : (
          filteredContracts.map((contract) => {
            const testemunhas = contract.assinantesETestemunhas.filter(s => s.tipo === 'testemunha');
            const assinantesLegais = contract.assinantesETestemunhas.filter(s => s.tipo === 'assinante_legal');

            return (
              <div
                key={contract.id}
                onClick={() => onSelectContract(contract)}
                className={`p-4 space-y-3 active:scale-[0.995] transition cursor-pointer ${
                  isDark ? 'hover:bg-[#181B26]' : 'hover:bg-slate-50'
                }`}
              >
                {/* Badges Row */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    isDark ? 'bg-white/[0.08] text-slate-200' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {CONTRACT_TYPE_LABELS[contract.tipo] || contract.tipo}
                  </span>
                  {contract.companyName && (
                    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded border max-w-full ${
                      isDark
                        ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                        : 'bg-blue-50 text-blue-800 border-blue-200'
                    }`}>
                      <Building2 className="w-3 h-3 shrink-0" />
                      <span className="truncate">{contract.companyName}</span>
                    </span>
                  )}
                  {contract.diasParaVencer !== undefined && contract.diasParaVencer < 0 && (
                    <span className="text-[10px] font-extrabold text-[#FF6369] bg-[#E5484D]/15 px-2 py-0.5 rounded border border-[#E5484D]/30">
                      Expirado há {Math.abs(contract.diasParaVencer)}d
                    </span>
                  )}
                  {contract.diasParaVencer !== undefined && contract.diasParaVencer >= 0 && contract.diasParaVencer <= 30 && (
                    <span className="text-[10px] font-extrabold text-[#FE5301] bg-[#FE5301]/15 px-2 py-0.5 rounded border border-[#FE5301]/30 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#FE5301]" /> Vence em {contract.diasParaVencer}d
                    </span>
                  )}
                </div>

                {/* Title */}
                <div>
                  <h3 className={`text-sm font-extrabold leading-snug ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {contract.titulo}
                  </h3>
                  {contract.numeroContrato && (
                    <span className={`text-[11px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {contract.numeroContrato}
                    </span>
                  )}
                </div>

                {/* Parties */}
                {contract.partes && contract.partes.length > 0 && (
                  <div className={`p-2.5 rounded-xl border space-y-1.5 text-xs ${
                    isDark ? 'bg-[#0E1017] border-white/[0.06]' : 'bg-slate-50 border-slate-200/80'
                  }`}>
                    {contract.partes.slice(0, 3).map((p, idx) => (
                      <div key={p.id || idx} className="flex items-center gap-1.5 min-w-0">
                        <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                          isDark
                            ? 'bg-[#FE5301]/15 text-[#FF7A33] border border-[#FE5301]/25'
                            : 'bg-orange-50 text-[#FE5301] border border-orange-200'
                        }`}>
                          {PARTY_ROLE_LABELS[p.tipoPapel] || p.tipoPapel}
                        </span>
                        <span className={`font-semibold truncate ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                          {p.nome}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Metrics Row: Value & Dates */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-[#0E1017] border-white/[0.06]' : 'bg-slate-50 border-slate-200/80'}`}>
                    <span className={`text-[10px] block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Valor &amp; Reajuste</span>
                    <div className={`font-black mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {formatCurrency(contract.valores.valorMensal)}
                    </div>
                    <span className="text-[10px] font-bold text-[#FE5301]">
                      {contract.valores.indiceReajuste || 'Sem índice'}
                    </span>
                  </div>
                  <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-[#0E1017] border-white/[0.06]' : 'bg-slate-50 border-slate-200/80'}`}>
                    <span className={`text-[10px] block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Validade</span>
                    <div className={`font-bold mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {formatDate(contract.validade)}
                    </div>
                    <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {assinantesLegais.length} Legal • {testemunhas.length} Test.
                    </span>
                  </div>
                </div>

                {/* Footer Row: Compliance & Actions */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="min-w-0">
                    <ContractAnomalyBadge anomalias={contract.anomalias} compact />
                  </div>
                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => onSelectContract(contract)}
                      className="px-4 py-2 text-xs font-black text-white bg-[#FE5301] hover:bg-[#FF6A1A] active:scale-95 rounded-xl transition shadow-md shadow-[#FE5301]/20"
                    >
                      Abrir Ficha
                    </button>
                    {canDelete && (
                      <button
                        onClick={() => {
                          if (confirm(`Deseja remover o contrato "${contract.titulo}"?`)) {
                            onDeleteContract(contract.id);
                          }
                        }}
                        title="Excluir contrato"
                        className={`p-2 rounded-xl border text-slate-400 hover:text-[#FF6369] hover:bg-[#E5484D]/10 transition ${
                          isDark ? 'border-white/[0.08]' : 'border-slate-200'
                        }`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table Content (>= lg) */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className={`border-b text-[11px] font-extrabold uppercase tracking-wider ${
              isDark 
                ? 'bg-[#08090C] border-white/[0.06] text-slate-400' 
                : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}>
              <th className="py-3.5 px-4">Contrato &amp; Modelo</th>
              <th className="py-3.5 px-4">Partes Envolvidas</th>
              <th className="py-3.5 px-4">Vigência &amp; Validade</th>
              <th className="py-3.5 px-4">Valores &amp; Reajuste</th>
              <th className="py-3.5 px-4">Assinantes / Testemunhas</th>
              <th className="py-3.5 px-4">Conformidade</th>
              <th className="py-3.5 px-4 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className={`divide-y text-xs ${
            isDark 
              ? 'divide-white/[0.04] text-slate-300' 
              : 'divide-slate-100 text-slate-600'
          }`}>
            {filteredContracts.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-14 text-slate-500">
                  <FileText className="w-8 h-8 mx-auto mb-2 opacity-50 text-[#FE5301]" />
                  <p className={`font-semibold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Nenhum contrato encontrado com os filtros selecionados.</p>
                </td>
              </tr>
            ) : (
              filteredContracts.map((contract) => {
                const testemunhas = contract.assinantesETestemunhas.filter(s => s.tipo === 'testemunha');
                const assinantesLegais = contract.assinantesETestemunhas.filter(s => s.tipo === 'assinante_legal');

                return (
                  <tr 
                    key={contract.id}
                    className={`transition group ${
                      isDark ? 'hover:bg-[#181B26]' : 'hover:bg-slate-50'
                    }`}
                  >
                    {/* Contrato & Modelo */}
                    <td className="py-4 px-4 max-w-[260px]">
                      <div className={`font-bold transition truncate ${
                        isDark ? 'text-white group-hover:text-[#FE5301]' : 'text-slate-900 group-hover:text-[#FE5301]'
                      }`} title={contract.titulo}>
                        {contract.titulo}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          isDark ? 'bg-white/[0.06] text-slate-300' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {CONTRACT_TYPE_LABELS[contract.tipo] || contract.tipo}
                        </span>
                        {contract.numeroContrato && (
                          <span className={`text-[10px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            {contract.numeroContrato}
                          </span>
                        )}
                      </div>
                      {contract.companyName && (
                        <div className={`mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded border max-w-full ${
                          isDark
                            ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`} title={`${contract.companyName}${contract.companyCnpj ? ` (${contract.companyCnpj})` : ''}`}>
                          <Building2 className="w-3 h-3 shrink-0" />
                          <span className="truncate">{contract.companyName}</span>
                        </div>
                      )}
                    </td>

                    {/* Partes (Contratantes / Contratados / Locador / Locatário) */}
                    <td className="py-4 px-4 max-w-[260px]">
                      <div className="space-y-1.5">
                        {contract.partes && contract.partes.length > 0 ? (
                          contract.partes.map((p, idx) => (
                            <div key={p.id || idx} className="leading-tight" title={`${PARTY_ROLE_LABELS[p.tipoPapel] || p.tipoPapel}: ${p.nome}${p.documento ? ` (${p.documento})` : ''}`}>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                                  isDark
                                    ? 'bg-[#FE5301]/15 text-[#FF7A33] border border-[#FE5301]/25'
                                    : 'bg-orange-50 text-[#FE5301] border border-orange-200'
                                }`}>
                                  {PARTY_ROLE_LABELS[p.tipoPapel] || p.tipoPapel}
                                </span>
                                <span className={`font-semibold truncate ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                                  {p.nome}
                                </span>
                              </div>
                              {p.documento && (
                                <span className={`text-[10px] block font-mono mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                  {p.documento}
                                </span>
                              )}
                            </div>
                          ))
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Partes não informadas</span>
                        )}
                      </div>
                    </td>

                    {/* Vigência & Validade */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        Até {formatDate(contract.validade)}
                      </div>
                      <div className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Início: {formatDate(contract.dataContrato)}
                      </div>
                      {contract.diasParaVencer !== undefined && (
                        <div className="mt-1.5">
                          {contract.diasParaVencer < 0 ? (
                            <span className="text-[10px] font-extrabold text-[#FF6369] bg-[#E5484D]/15 px-2 py-0.5 rounded border border-[#E5484D]/30">
                              Expirado há {Math.abs(contract.diasParaVencer)}d
                            </span>
                          ) : contract.diasParaVencer <= 30 ? (
                            <span className="text-[10px] font-extrabold text-[#FE5301] bg-[#FE5301]/15 px-2 py-0.5 rounded border border-[#FE5301]/30 flex items-center gap-1 w-fit">
                              <Clock className="w-3 h-3 text-[#FE5301]" /> Vence em {contract.diasParaVencer}d
                            </span>
                          ) : (
                            <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                              {contract.diasParaVencer} dias restantes
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Valores & Reajuste */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className={`font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {formatCurrency(contract.valores.valorMensal)}
                        <span className={`text-[10px] font-normal ${isDark ? 'text-slate-400' : 'text-slate-500'}`}> /mês</span>
                      </div>
                      <div className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Reajuste: <strong className="text-[#FE5301]">{contract.valores.indiceReajuste || 'Sem índice'}</strong>
                      </div>
                    </td>

                    {/* Assinantes & Testemunhas */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Users className={`w-3.5 h-3.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                        <span className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                          {assinantesLegais.length} Legal / {testemunhas.length} Test.
                        </span>
                      </div>
                      {testemunhas.length < 2 && ['aluguel_residencial', 'aluguel_comercial', 'prestacao_servicos'].includes(contract.tipo) && (
                        <span className="text-[10px] text-[#FF6369] font-bold block mt-1">
                          ⚠️ Falta 2ª testemunha
                        </span>
                      )}
                    </td>

                    {/* Conformidade */}
                    <td className="py-4 px-4">
                      <div className="space-y-1">
                        <div>
                          <ContractAnomalyBadge anomalias={contract.anomalias} compact />
                        </div>
                      </div>
                    </td>

                    {/* Ações */}
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => onSelectContract(contract)}
                          className="px-3.5 py-1.5 text-xs font-black text-white bg-[#FE5301] hover:bg-[#FF6A1A] rounded-xl transition shadow-md shadow-[#FE5301]/20"
                        >
                          Ficha
                        </button>
                        {canDelete && (
                          <button
                            onClick={() => {
                              if (confirm(`Deseja remover o contrato "${contract.titulo}"?`)) {
                                onDeleteContract(contract.id);
                              }
                            }}
                            title="Excluir contrato"
                            className="p-1.5 text-slate-400 hover:text-[#FF6369] hover:bg-[#E5484D]/10 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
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
  );
};
