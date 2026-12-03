'use client';

import React from 'react';
import { Contract, DashboardMetrics } from '@/types/contract';
import { Company, getCompanyDisplayName } from '@/types/company';
import { CONTRACT_TYPE_LABELS, PARTY_ROLE_LABELS } from '@/lib/mockData';
import { ContractAnomalyBadge } from './ContractAnomalyBadge';
import { useTheme } from '@/contexts/ThemeContext';
import { 
  FileText, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  ShieldAlert, 
  ArrowUpRight, 
  Building, 
  Building2,
  ChevronRight,
  FileCheck2
} from 'lucide-react';

interface DashboardViewProps {
  metrics: DashboardMetrics;
  contracts: Contract[];
  companies?: Company[];
  canImport?: boolean;
  onSelectContract: (contract: Contract) => void;
  onOpenUpload: () => void;
  onNavigateToContracts: (filter?: string, companyId?: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  metrics,
  contracts,
  companies = [],
  canImport = true,
  onSelectContract,
  onOpenUpload,
  onNavigateToContracts
}) => {
  const { isDark } = useTheme();

  const urgentContracts = contracts.filter(c => 
    c.status === 'vencido' || 
    c.status === 'proximo_vencimento' || 
    (c.anomalias && c.anomalias.some(a => a.severidade === 'alta'))
  );

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Top Hero Banner */}
      <div className={`rounded-2xl sm:rounded-3xl p-5 sm:p-9 border shadow-xl relative overflow-hidden transition-colors ${
        isDark 
          ? 'bg-gradient-to-br from-[#161824] via-[#0E1018] to-[#08090C] text-white border-white/[0.08]' 
          : 'bg-gradient-to-br from-white via-orange-50/20 to-slate-50 text-slate-900 border-slate-200'
      }`}>
        <div className="absolute -right-20 -top-20 w-96 h-96 bg-[#FE5301]/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FE5301]/15 border border-[#FE5301]/30 text-[#FE5301] text-[10px] sm:text-xs font-black mb-3 sm:mb-4 tracking-wide">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>SISTEMA DE AUDITORIA &amp; VIGÊNCIA ATIVA</span>
          </div>
          <h1 className={`text-xl sm:text-4xl font-black tracking-tight leading-tight ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            Gestão Ativa de Contratos &amp; Radar de Conformidade
          </h1>
          <p className={`mt-2.5 sm:mt-3 text-xs sm:text-sm leading-relaxed max-w-2xl ${
            isDark ? 'text-slate-300' : 'text-slate-600'
          }`}>
            Monitoramento executivo de instrumentos de trabalho (CLT/PJ), locações comerciais e residenciais, contratos temporários e prestadores com extração automática de cláusulas essenciais e prevenção de passivos.
          </p>
          <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3.5">
            {canImport && (
              <button
                onClick={onOpenUpload}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#FE5301] hover:bg-[#FF6A1A] active:scale-[0.98] text-white text-xs font-black px-5 py-3 rounded-xl shadow-lg shadow-[#FE5301]/25 transition"
              >
                <FileText className="w-4 h-4" />
                <span>Importar &amp; Auditar Contrato</span>
              </button>
            )}
            <button
              onClick={() => onNavigateToContracts('urgentes')}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 text-xs font-bold px-5 py-3 rounded-xl border transition ${
                isDark 
                  ? 'bg-[#1C1F2B] hover:bg-[#252A38] text-slate-200 border-white/[0.08]' 
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 shadow-xs'
              }`}
            >
              <span>{urgentContracts.length} Pendências no Radar</span>
              <ArrowUpRight className="w-4 h-4 text-[#FE5301]" />
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid (2x2 no celular, 4 colunas no desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Contratos */}
        <div 
          onClick={() => onNavigateToContracts()}
          className={`p-5 rounded-2xl border transition cursor-pointer group ${
            isDark 
              ? 'bg-[#12141D] border-white/[0.08] hover:border-[#FE5301]/40 hover:bg-[#181B26]' 
              : 'bg-white border-slate-200 hover:border-[#FE5301]/40 hover:bg-slate-50 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Contratos sob Gestão
            </span>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
              isDark 
                ? 'bg-white/[0.05] text-slate-300 group-hover:text-[#FE5301] group-hover:bg-[#FE5301]/10' 
                : 'bg-slate-100 text-slate-600 group-hover:text-[#FE5301] group-hover:bg-[#FE5301]/10'
            }`}>
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{metrics.totalContratos}</div>
            <p className="text-xs text-[#FE5301] mt-1 font-bold flex items-center gap-1">
              <span>{formatCurrency(metrics.valorTotalMensal)}/mês ativo</span>
            </p>
          </div>
        </div>

        {/* Próximos do Vencimento */}
        <div 
          onClick={() => onNavigateToContracts('proximo_vencimento')}
          className={`p-5 rounded-2xl border transition cursor-pointer group relative overflow-hidden ${
            isDark 
              ? 'bg-[#12141D] border-[#FE5301]/30 hover:border-[#FE5301] hover:bg-[#181B26]' 
              : 'bg-white border-[#FE5301]/40 hover:border-[#FE5301] hover:bg-slate-50 shadow-xs'
          }`}
        >
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#FE5301]"></div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#FE5301] uppercase tracking-wider">
              A Vencer (&le; 30 dias)
            </span>
            <div className="w-10 h-10 rounded-xl bg-[#FE5301]/15 flex items-center justify-center text-[#FE5301] group-hover:scale-105 transition">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black text-[#FE5301]">{metrics.proximosVencimento30Dias}</div>
            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Exigem renovação ou envio de aviso prévio
            </p>
          </div>
        </div>

        {/* Fora de Padrão */}
        <div 
          onClick={() => onNavigateToContracts('anomalias')}
          className={`p-5 rounded-2xl border transition cursor-pointer group relative overflow-hidden ${
            isDark 
              ? 'bg-[#12141D] border-[#E5484D]/30 hover:border-[#E5484D] hover:bg-[#181B26]' 
              : 'bg-white border-[#E5484D]/30 hover:border-[#E5484D] hover:bg-slate-50 shadow-xs'
          }`}
        >
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#E5484D]"></div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#FF6369] uppercase tracking-wider">
              Fora do Padrão
            </span>
            <div className="w-10 h-10 rounded-xl bg-[#E5484D]/15 flex items-center justify-center text-[#FF6369] group-hover:scale-105 transition">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black text-[#FF6369]">{metrics.contratosComAnomalias}</div>
            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Contratos com cláusulas ou dados irregulares
            </p>
          </div>
        </div>

        {/* Vencidos */}
        <div 
          onClick={() => onNavigateToContracts('vencido')}
          className={`p-5 rounded-2xl border transition cursor-pointer group ${
            isDark 
              ? 'bg-[#12141D] border-white/[0.08] hover:border-white/20 hover:bg-[#181B26]' 
              : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Vencidos / Expirados
            </span>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
              isDark ? 'bg-white/[0.05] text-slate-400 group-hover:text-white' : 'bg-slate-100 text-slate-500 group-hover:text-slate-800'
            }`}>
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className={`text-3xl font-black ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{metrics.contratosVencidos}</div>
            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {metrics.contratosVencidos > 0 ? 'Exigem distrato ou aditivo' : 'Zero passivos vencidos'}
            </p>
          </div>
        </div>
      </div>

      {/* Main Split: Radar & Model Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols): Radar de Alertas */}
        <div className={`lg:col-span-2 rounded-3xl border p-6 sm:p-7 space-y-5 transition-colors ${
          isDark ? 'bg-[#12141D] border-white/[0.08]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className={`flex items-center justify-between border-b pb-4 ${isDark ? 'border-white/[0.06]' : 'border-slate-100'}`}>
            <div>
              <h2 className={`text-base font-bold flex items-center gap-2.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                <div className="w-2.5 h-2.5 rounded-full bg-[#FE5301] animate-pulse"></div>
                <span>Radar de Alertas Críticos &amp; Vencimentos</span>
              </h2>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Instrumentos com vencimento próximo ou anomalias que expõem a empresa a riscos.
              </p>
            </div>
            <button
              onClick={() => onNavigateToContracts('urgentes')}
              className="text-xs font-bold text-[#FE5301] hover:underline flex items-center gap-1"
            >
              <span>Ver todos</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3.5">
            {urgentContracts.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <CheckCircle2 className="w-12 h-12 text-[#30A46C] mx-auto mb-3" />
                <p className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Carteira 100% em Conformidade</p>
                <p className="text-xs text-slate-400 mt-1">Nenhum contrato vencendo nos próximos 30 dias ou com anomalias legais.</p>
              </div>
            ) : (
              urgentContracts.slice(0, 4).map((contract) => {
                const isExpired = contract.status === 'vencido';
                const isExpiringSoon = contract.status === 'proximo_vencimento';
                const hasAnomalies = contract.anomalias && contract.anomalias.length > 0;

                return (
                  <div
                    key={contract.id}
                    onClick={() => onSelectContract(contract)}
                    className={`p-4.5 rounded-2xl border transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 group ${
                      isDark 
                        ? 'border-white/[0.06] bg-[#181B26]/60 hover:bg-[#1E2230] hover:border-[#FE5301]/40' 
                        : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100 hover:border-[#FE5301]/40'
                    }`}
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded ${
                          isDark ? 'bg-white/[0.08] text-slate-300' : 'bg-slate-200/80 text-slate-700'
                        }`}>
                          {CONTRACT_TYPE_LABELS[contract.tipo] || contract.tipo}
                        </span>

                        {contract.companyName && (
                          <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded border ${
                            isDark
                              ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                              : 'bg-blue-50 text-blue-800 border-blue-200'
                          }`}>
                            <Building2 className="w-3 h-3" />
                            {contract.companyName}
                          </span>
                        )}
                        
                        {isExpired && (
                          <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded bg-[#E5484D]/20 text-[#FF6369] border border-[#E5484D]/40">
                            Expirado há {Math.abs(contract.diasParaVencer || 0)}d
                          </span>
                        )}

                        {isExpiringSoon && (
                          <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded bg-[#FE5301]/20 text-[#FE5301] border border-[#FE5301]/40 flex items-center gap-1 font-bold">
                            <Clock className="w-3 h-3 text-[#FE5301]" />
                            Vence em {contract.diasParaVencer}d ({contract.validade})
                          </span>
                        )}

                        {hasAnomalies && (
                          <ContractAnomalyBadge anomalias={contract.anomalias} compact />
                        )}
                      </div>

                      <h3 className={`text-sm font-bold group-hover:text-[#FE5301] transition ${
                        isDark ? 'text-white' : 'text-slate-900'
                      }`}>
                        {contract.titulo}
                      </h3>

                      <div className={`flex flex-wrap items-center gap-x-5 gap-y-1 text-xs ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                      }`}>
                        <span>
                          <strong className={isDark ? 'text-slate-300' : 'text-slate-800'}>Partes:</strong>{' '}
                          {contract.partes
                            .map(p => `${PARTY_ROLE_LABELS[p.tipoPapel] || p.tipoPapel}: ${p.nome}`)
                            .join(' • ')}
                        </span>
                        {contract.valores.valorMensal && (
                          <span>
                            <strong className={isDark ? 'text-slate-300' : 'text-slate-800'}>Valor:</strong> {formatCurrency(contract.valores.valorMensal)}/mês
                          </span>
                        )}
                      </div>
                    </div>

                    <div className={`shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 ${
                      isDark ? 'border-white/[0.05]' : 'border-slate-200'
                    }`}>
                      <span className="text-xs font-bold text-[#FE5301] group-hover:translate-x-0.5 transition flex items-center gap-1">
                        Auditar Ficha <ArrowUpRight className="w-4 h-4 text-[#FE5301]" />
                      </span>
                      <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {contract.assinantesETestemunhas.length} signatários
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column (1 col): Model Distribution */}
        <div className={`rounded-3xl border p-6 sm:p-7 space-y-6 transition-colors ${
          isDark ? 'bg-[#12141D] border-white/[0.08]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div>
            <h2 className={`text-base font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              <Building className="w-4 h-4 text-[#FE5301]" />
              <span>Modelos na Carteira</span>
            </h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Segmentação por tipologia jurídica.
            </p>
          </div>

          <div className="space-y-4">
            {metrics.distribuicaoPorTipo.map((item) => {
              const label = CONTRACT_TYPE_LABELS[item.tipo] || item.label;
              const percent = metrics.totalContratos > 0 
                ? Math.round((item.count / metrics.totalContratos) * 100) 
                : 0;

              return (
                <div key={item.tipo} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className={isDark ? 'text-slate-200' : 'text-slate-700'}>{label}</span>
                    <span className="text-[#FE5301] font-bold">{item.count} <span className={isDark ? 'text-slate-400 font-normal' : 'text-slate-500 font-normal'}>({percent}%)</span></span>
                  </div>
                  <div className={`w-full h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/[0.05]' : 'bg-slate-100'}`}>
                    <div 
                      className="h-full bg-gradient-to-r from-[#D44200] to-[#FE5301] rounded-full transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {companies.length > 0 && (
            <div className={`pt-5 border-t space-y-2.5 ${isDark ? 'border-white/[0.06]' : 'border-slate-100'}`}>
              <h3 className="text-xs font-black text-[#FE5301] uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                <span>Contratos por Empresa / Filial</span>
              </h3>
              <div className="space-y-1.5">
                {companies.map(comp => {
                  const count = contracts.filter(c => c.companyId === comp.id).length;
                  return (
                    <button
                      key={comp.id}
                      onClick={() => onNavigateToContracts('all', comp.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs transition border ${
                        isDark
                          ? 'bg-[#181B26] border-white/[0.06] hover:border-[#FE5301]/50 text-slate-200'
                          : 'bg-slate-50 border-slate-200 hover:border-[#FE5301]/50 text-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">{getCompanyDisplayName(comp)}</div>
                        <div className={`text-[10px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{comp.cnpj}</div>
                      </div>
                      <span className="text-xs font-black text-[#FE5301] shrink-0">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className={`pt-5 border-t space-y-2.5 ${isDark ? 'border-white/[0.06]' : 'border-slate-100'}`}>
            <h3 className="text-xs font-black text-[#FE5301] uppercase tracking-wider">
              Critérios de Auditoria Automática
            </h3>
            <ul className={`text-xs space-y-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FE5301]"></span>
                <span>Exigência de 2 testemunhas (título executivo)</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FE5301]"></span>
                <span>Índice inflacionário obrigatório (&ge; 12 meses)</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FE5301]"></span>
                <span>Alerta de renovação com aviso &lt; 15 dias</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FE5301]"></span>
                <span>Teto de 180 dias em trabalho temporário (Lei 6.019)</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
