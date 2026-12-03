'use client';

import React, { useState } from 'react';
import { Contract } from '@/types/contract';
import { Company, getCompanyDisplayName } from '@/types/company';
import { CONTRACT_TYPE_LABELS, PARTY_ROLE_LABELS } from '@/lib/mockData';
import { ContractAnomalyBadge } from './ContractAnomalyBadge';
import { useTheme } from '@/contexts/ThemeContext';
import { 
  X, 
  Calendar, 
  DollarSign, 
  Users, 
  Clock, 
  AlertTriangle, 
  ShieldCheck, 
  CheckCircle2, 
  FileCode,
  Building2
} from 'lucide-react';

interface ContractDetailModalProps {
  contract: Contract | null;
  onClose: () => void;
  onUpdateContract?: (updated: Contract) => void;
  companies?: Company[];
  canEdit?: boolean;
}

export const ContractDetailModal: React.FC<ContractDetailModalProps> = ({
  contract,
  onClose,
  onUpdateContract,
  companies = [],
  canEdit = false
}) => {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<'geral' | 'partes' | 'valores' | 'signatarios' | 'anomalias' | 'texto'>('geral');

  if (!contract) return null;

  const formatCurrency = (val?: number) => {
    if (!val) return 'Não especificado';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr || dateStr.toLowerCase() === 'indeterminado') return 'Indeterminado';
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  };

  const getTabClass = (tab: typeof activeTab) => {
    const isActive = activeTab === tab;
    if (isActive) {
      return 'border-[#FE5301] text-[#FE5301]';
    }
    return isDark
      ? 'border-transparent text-slate-400 hover:text-white'
      : 'border-transparent text-slate-500 hover:text-slate-900';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className={`w-full max-w-4xl h-[100dvh] sm:h-auto sm:max-h-[92vh] rounded-none sm:rounded-3xl shadow-2xl border-0 sm:border overflow-hidden flex flex-col transition-colors ${
        isDark ? 'bg-[#12141C] text-slate-100 border-white/[0.1]' : 'bg-white text-slate-800 border-slate-200'
      }`}>
        {/* Header (sempre fixo no topo do modal) */}
        <div className={`shrink-0 p-4 sm:p-6 pt-safe border-b flex items-start justify-between ${
          isDark ? 'border-white/[0.08] bg-[#0E1017]' : 'border-slate-100 bg-slate-50'
        }`}>
          <div className="space-y-2 min-w-0 pr-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#FE5301]/20 text-[#FE5301] border border-[#FE5301]/30">
                {CONTRACT_TYPE_LABELS[contract.tipo] || contract.tipo}
              </span>
              {contract.companyName && (
                <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded border ${
                  isDark
                    ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                    : 'bg-blue-50 text-blue-800 border-blue-200'
                }`}>
                  <Building2 className="w-3 h-3" />
                  {contract.companyName}
                </span>
              )}
              {contract.numeroContrato && (
                <span className={`text-xs font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {contract.numeroContrato}
                </span>
              )}
            </div>
            <h2 className={`text-xl font-black truncate ${isDark ? 'text-white' : 'text-slate-900'}`} title={contract.titulo}>
              {contract.titulo}
            </h2>
          </div>

          <button
            onClick={onClose}
            className={`shrink-0 p-2 rounded-xl transition ${
              isDark ? 'text-slate-400 hover:text-white hover:bg-white/[0.05]' : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs (sempre fixo abaixo do cabeçalho) */}
        <div className={`shrink-0 flex border-b px-4 sm:px-6 gap-4 sm:gap-6 text-xs font-bold overflow-x-auto ${
          isDark ? 'border-white/[0.08] bg-[#0E1017]' : 'border-slate-200 bg-slate-50'
        }`}>
          <button
            onClick={() => setActiveTab('geral')}
            className={`py-3.5 flex items-center gap-2 border-b-2 transition whitespace-nowrap shrink-0 ${getTabClass('geral')}`}
          >
            <Calendar className="w-4 h-4" />
            Vigência &amp; Prazos
          </button>
          <button
            onClick={() => setActiveTab('partes')}
            className={`py-3.5 flex items-center gap-2 border-b-2 transition whitespace-nowrap shrink-0 ${getTabClass('partes')}`}
          >
            <Users className="w-4 h-4" />
            Partes ({contract.partes.length})
          </button>
          <button
            onClick={() => setActiveTab('valores')}
            className={`py-3.5 flex items-center gap-2 border-b-2 transition whitespace-nowrap shrink-0 ${getTabClass('valores')}`}
          >
            <DollarSign className="w-4 h-4" />
            Valores &amp; Reajuste
          </button>
          <button
            onClick={() => setActiveTab('signatarios')}
            className={`py-3.5 flex items-center gap-2 border-b-2 transition whitespace-nowrap shrink-0 ${getTabClass('signatarios')}`}
          >
            <ShieldCheck className="w-4 h-4" />
            Assinantes &amp; Testemunhas ({contract.assinantesETestemunhas.length})
          </button>
          <button
            onClick={() => setActiveTab('anomalias')}
            className={`py-3.5 flex items-center gap-2 border-b-2 transition whitespace-nowrap shrink-0 ${getTabClass('anomalias')}`}
          >
            <AlertTriangle className="w-4 h-4 text-[#FE5301]" />
            Auditoria ({contract.anomalias?.length || 0})
          </button>
          {contract.textoOriginal && (
            <button
              onClick={() => setActiveTab('texto')}
              className={`py-3.5 flex items-center gap-2 border-b-2 transition whitespace-nowrap shrink-0 ${getTabClass('texto')}`}
            >
              <FileCode className="w-4 h-4" />
              Texto Extraído
            </button>
          )}
        </div>

        {/* Tab Body (única área rolável) */}
        <div className="p-4 sm:p-6 min-h-0 flex-1 overflow-y-auto overscroll-contain space-y-5 sm:space-y-6 text-xs">
          {/* 1. Geral & Prazos */}
          {activeTab === 'geral' && (
            <div className="space-y-5">
              {/* Vínculo com Empresa / Filial */}
              <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isDark ? 'bg-[#181B26] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-start gap-2.5">
                  <div className="p-2 rounded-xl bg-[#FE5301]/15 border border-[#FE5301]/30 text-[#FE5301] shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className={`text-[10px] font-extrabold uppercase tracking-wider block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Empresa / Filial Vinculada
                    </span>
                    <div className={`font-bold text-xs mt-0.5 ${isDark ? 'text-white' : 'text-black'}`}>
                      {contract.companyName || 'Nenhuma empresa/filial vinculada'}
                    </div>
                    {contract.companyCnpj && (
                      <span className={`text-[11px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        CNPJ: {contract.companyCnpj}
                      </span>
                    )}
                  </div>
                </div>

                {canEdit && onUpdateContract && companies.length > 0 && (
                  <select
                    value={contract.companyId || ''}
                    onChange={(e) => {
                      const nextId = e.target.value || undefined;
                      const comp = companies.find(c => c.id === nextId);
                      onUpdateContract({
                        ...contract,
                        companyId: nextId,
                        companyName: comp ? getCompanyDisplayName(comp) : undefined,
                        companyCnpj: comp?.cnpj
                      });
                    }}
                    className={`text-xs font-semibold px-3 py-2 rounded-xl border focus:outline-none focus:border-[#FE5301] sm:w-64 ${
                      isDark
                        ? 'bg-[#12141C] border-white/[0.1] text-white'
                        : 'bg-white border-slate-300 text-black'
                    }`}
                  >
                    <option value="">— Sem empresa vinculada —</option>
                    {companies.filter(c => c.status === 'ativo').map(comp => (
                      <option key={comp.id} value={comp.id}>
                        {getCompanyDisplayName(comp)} ({comp.cnpj})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {contract.resumo && (
                <div className={`p-4 rounded-2xl border leading-relaxed ${
                  isDark
                    ? 'bg-[#181B26] border-white/[0.06] text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}>
                  <strong className={`block mb-1 font-bold ${isDark ? 'text-white' : 'text-black'}`}>Objeto do Instrumento:</strong>
                  {contract.resumo}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`p-5 rounded-2xl border space-y-3 ${
                  isDark ? 'border-white/[0.06] bg-[#181B26]' : 'border-slate-200 bg-slate-50'
                }`}>
                  <h4 className={`font-bold flex items-center gap-2 border-b pb-2.5 ${
                    isDark ? 'text-white border-white/[0.06]' : 'text-black border-slate-200'
                  }`}>
                    <Calendar className="w-4 h-4 text-[#FE5301]" />
                    <span>Datas e Vigência</span>
                  </h4>
                  <div className="space-y-2.5">
                    <div className="flex justify-between">
                      <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Data de Celebração:</span>
                      <strong className={isDark ? 'text-white' : 'text-black'}>{formatDate(contract.dataContrato)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Início da Vigência:</span>
                      <strong className={isDark ? 'text-white' : 'text-black'}>{formatDate(contract.prazos.dataInicio)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Validade / Término:</span>
                      <strong className="text-[#FE5301]">{formatDate(contract.validade)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Tipo de Vigência:</span>
                      <span className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>
                        {contract.prazos.prazoDeterminado ? 'Prazo Determinado' : 'Prazo Indeterminado'}
                      </span>
                    </div>
                    {contract.prazos.duracaoMeses && (
                      <div className="flex justify-between">
                        <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Duração Contratual:</span>
                        <span className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>{contract.prazos.duracaoMeses} meses</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className={`p-5 rounded-2xl border space-y-3 ${
                  isDark ? 'border-white/[0.06] bg-[#181B26]' : 'border-slate-200 bg-slate-50'
                }`}>
                  <h4 className={`font-bold flex items-center gap-2 border-b pb-2.5 ${
                    isDark ? 'text-white border-white/[0.06]' : 'text-black border-slate-200'
                  }`}>
                    <Clock className="w-4 h-4 text-[#FE5301]" />
                    <span>Prazos &amp; Renovação</span>
                  </h4>
                  <div className="space-y-2.5">
                    <div className="flex justify-between">
                      <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Renovação Automática:</span>
                      <strong className={contract.prazos.renovacaoAutomatica ? 'text-[#FE5301]' : (isDark ? 'text-white' : 'text-black')}>
                        {contract.prazos.renovacaoAutomatica ? 'Sim (Automática)' : 'Não'}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Aviso Prévio Mínimo:</span>
                      <strong className={isDark ? 'text-white' : 'text-black'}>{contract.prazos.diasAvisoPrevio || 30} dias</strong>
                    </div>
                    {contract.prazos.prazoLimiteRenovacao && (
                      <div className="flex justify-between">
                        <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Data Limite p/ Não-Renovação:</span>
                        <strong className="text-[#E5484D]">{formatDate(contract.prazos.prazoLimiteRenovacao)}</strong>
                      </div>
                    )}
                    <div className={`flex justify-between pt-2 border-t ${isDark ? 'border-white/[0.06]' : 'border-slate-200'}`}>
                      <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Vencimento:</span>
                      {contract.diasParaVencer !== undefined ? (
                        contract.diasParaVencer < 0 ? (
                          <span className="font-bold text-[#E5484D]">Expirado há {Math.abs(contract.diasParaVencer)} dias</span>
                        ) : (
                          <span className="font-bold text-[#FE5301]">Resta(m) {contract.diasParaVencer} dias</span>
                        )
                      ) : (
                        <span className={`font-bold ${isDark ? 'text-slate-300' : 'text-emerald-700'}`}>Vigente</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Resumo de Partes Envolvidas (Contratantes / Contratados / Locador / Locatário) */}
              <div className={`p-5 rounded-2xl border space-y-3 ${
                isDark ? 'border-white/[0.06] bg-[#181B26]' : 'border-slate-200 bg-slate-50'
              }`}>
                <h4 className={`font-bold flex items-center gap-2 border-b pb-2.5 ${
                  isDark ? 'text-white border-white/[0.06]' : 'text-slate-900 border-slate-200'
                }`}>
                  <Users className="w-4 h-4 text-[#FE5301]" />
                  <span>Partes do Contrato (Contratantes / Contratados / Locador / Locatário)</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {contract.partes.map((parte, idx) => (
                    <div
                      key={parte.id || idx}
                      className={`p-3.5 rounded-xl border space-y-1 ${
                        isDark ? 'bg-[#12141C] border-white/[0.06]' : 'bg-white border-slate-200'
                      }`}
                    >
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#FE5301]/15 text-[#FE5301] border border-[#FE5301]/30 inline-block">
                        {PARTY_ROLE_LABELS[parte.tipoPapel] || parte.tipoPapel}
                      </span>
                      <div className={`font-bold text-xs ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {parte.nome}
                      </div>
                      {parte.documento && (
                        <div className={`text-[11px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {parte.documento}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Quadro Resumo — Principais Tópicos Separados */}
              {contract.topicos && contract.topicos.length > 0 && (
                <div className={`p-5 rounded-2xl border space-y-3 ${
                  isDark ? 'border-[#FE5301]/25 bg-[#181B26]' : 'border-orange-200 bg-orange-50/40'
                }`}>
                  <h4 className={`font-bold flex items-center justify-between border-b pb-2.5 ${
                    isDark ? 'text-white border-white/[0.06]' : 'text-slate-900 border-orange-200/70'
                  }`}>
                    <span className="flex items-center gap-2">
                      <FileCode className="w-4 h-4 text-[#FE5301]" />
                      <span>Quadro Resumo — Principais Tópicos</span>
                    </span>
                    <span className="text-[11px] font-semibold text-[#FE5301]">
                      {contract.topicos.length} tópico(s)
                    </span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {contract.topicos.map((topico, idx) => (
                      <div
                        key={topico.chave || idx}
                        className={`p-3.5 rounded-xl border space-y-1 ${
                          isDark ? 'bg-[#12141C] border-white/[0.06]' : 'bg-white border-slate-200'
                        }`}
                      >
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FE5301] block">
                          {topico.titulo}
                        </span>
                        <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                          {topico.conteudo}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. Partes */}
          {activeTab === 'partes' && (
            <div className="space-y-4">
              <h4 className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Qualificação das Partes Contratantes</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {contract.partes.map((parte, idx) => (
                  <div key={parte.id || idx} className={`p-5 rounded-2xl border space-y-2.5 ${
                    isDark ? 'border-white/[0.06] bg-[#181B26]' : 'border-slate-200 bg-slate-50'
                  }`}>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#FE5301]/20 text-[#FE5301] border border-[#FE5301]/30 inline-block">
                      {PARTY_ROLE_LABELS[parte.tipoPapel] || parte.tipoPapel}
                    </span>
                    <div className={`font-black text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{parte.nome}</div>
                    <div className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                      <strong className={isDark ? 'text-slate-400' : 'text-slate-500'}>Documento (CNPJ/CPF):</strong>{' '}
                      <span className={`font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{parte.documento || 'Não informado'}</span>
                    </div>
                    {parte.email && (
                      <div className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                        <strong className={isDark ? 'text-slate-400' : 'text-slate-500'}>E-mail:</strong> {parte.email}
                      </div>
                    )}
                    {parte.representanteLegal && (
                      <div className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                        <strong className={isDark ? 'text-slate-400' : 'text-slate-500'}>Representante Legal:</strong> {parte.representanteLegal}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Valores & Reajuste */}
          {activeTab === 'valores' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className={`p-5 rounded-2xl border ${isDark ? 'border-white/[0.06] bg-[#181B26]' : 'border-slate-200 bg-slate-50'}`}>
                  <span className={`block text-[11px] font-semibold uppercase ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Valor Mensal</span>
                  <div className="text-xl font-black text-[#FE5301] mt-1">
                    {formatCurrency(contract.valores.valorMensal)}
                  </div>
                </div>
                <div className={`p-5 rounded-2xl border ${isDark ? 'border-white/[0.06] bg-[#181B26]' : 'border-slate-200 bg-slate-50'}`}>
                  <span className={`block text-[11px] font-semibold uppercase ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Valor Global Estimado</span>
                  <div className={`text-xl font-black mt-1 ${isDark ? 'text-white' : 'text-black'}`}>
                    {formatCurrency(contract.valores.valorTotal)}
                  </div>
                </div>
                <div className={`p-5 rounded-2xl border ${isDark ? 'border-white/[0.06] bg-[#181B26]' : 'border-slate-200 bg-slate-50'}`}>
                  <span className={`block text-[11px] font-semibold uppercase ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Índice de Reajuste</span>
                  <div className="text-xl font-black text-[#FE5301] mt-1">
                    {contract.valores.indiceReajuste || 'Sem reajuste'}
                  </div>
                </div>
              </div>

              <div className={`p-5 rounded-2xl border space-y-3 ${isDark ? 'border-white/[0.06] bg-[#181B26]' : 'border-slate-200 bg-slate-50'}`}>
                <h4 className={`font-bold border-b pb-2 ${isDark ? 'text-white border-white/[0.06]' : 'text-black border-slate-200'}`}>
                  Condições Financeiras &amp; Garantias
                </h4>
                <div className={`grid grid-cols-2 gap-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  <div>
                    <span className={`block text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Forma de Liquidação:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>{contract.valores.formaPagamento || 'Boleto / Transferência'}</span>
                  </div>
                  <div>
                    <span className={`block text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Dia de Vencimento:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>Dia {contract.valores.diaVencimento || '10'} de cada mês</span>
                  </div>
                  {contract.valores.multaRescisoriaPercentual && (
                    <div>
                      <span className={`block text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Multa Rescisória:</span>
                      <span className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>{contract.valores.multaRescisoriaPercentual}% sobre o saldo</span>
                    </div>
                  )}
                  {contract.valores.garantiaTipo && (
                    <div>
                      <span className={`block text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Garantia:</span>
                      <span className={`font-bold capitalize ${isDark ? 'text-white' : 'text-black'}`}>{contract.valores.garantiaTipo.replace(/_/g, ' ')}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. Assinantes Legais e Testemunhas */}
          {activeTab === 'signatarios' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>
                  Signatários Legais e Testemunhas Instrumentárias
                </h4>
                <span className="text-[11px] font-semibold text-[#FE5301]">
                  Art. 784, III do CPC exige 2 testemunhas para título executivo.
                </span>
              </div>

              {/* Mobile Cards (< sm) */}
              <div className="sm:hidden space-y-2.5">
                {contract.assinantesETestemunhas.map((signer, idx) => (
                  <div
                    key={signer.id || idx}
                    className={`p-3.5 rounded-2xl border space-y-1.5 ${
                      isDark ? 'bg-[#181B26] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className={`font-bold text-xs ${isDark ? 'text-white' : 'text-black'}`}>
                        {signer.nome}
                      </div>
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                        signer.tipo === 'testemunha'
                          ? isDark
                            ? 'bg-[#FE5301]/20 text-[#FF7A33] border border-[#FE5301]/30'
                            : 'bg-orange-100 text-[#D44200] border border-orange-300'
                          : isDark
                            ? 'bg-white/[0.1] text-white'
                            : 'bg-slate-200 text-black'
                      }`}>
                        {signer.tipo === 'testemunha' ? 'Testemunha' : 'Legal'}
                      </span>
                    </div>
                    <div className={`font-mono font-semibold text-xs ${isDark ? 'text-slate-100' : 'text-black'}`}>
                      {signer.documento}
                    </div>
                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className={isDark ? 'text-slate-300' : 'text-black'}>{signer.papel}</span>
                      <span className={`inline-flex items-center gap-1 font-bold ${isDark ? 'text-[#4CC38A]' : 'text-emerald-700'}`}>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Assinado
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table (>= sm) */}
              <div className={`hidden sm:block overflow-x-auto rounded-2xl border ${
                isDark ? 'border-white/[0.08] bg-[#12141C]' : 'border-slate-200 bg-white'
              }`}>
                <table className="w-full text-left text-xs">
                  <thead className={`border-b font-bold uppercase text-[11px] ${
                    isDark
                      ? 'bg-[#0B0D13] border-white/[0.06] text-slate-300'
                      : 'bg-slate-100 border-slate-200 text-black'
                  }`}>
                    <tr>
                      <th className="py-3 px-4">Nome Completo</th>
                      <th className="py-3 px-4">Documento (CPF/CNPJ)</th>
                      <th className="py-3 px-4">Qualificação</th>
                      <th className="py-3 px-4">Classificação</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200'}`}>
                    {contract.assinantesETestemunhas.map((signer, idx) => (
                      <tr
                        key={signer.id || idx}
                        className={isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50 bg-white'}
                      >
                        <td className={`py-3 px-4 font-bold ${isDark ? 'text-white' : 'text-black'}`}>
                          {signer.nome}
                        </td>
                        <td className={`py-3 px-4 font-mono font-semibold ${isDark ? 'text-slate-100' : 'text-black'}`}>
                          {signer.documento}
                        </td>
                        <td className={`py-3 px-4 font-medium ${isDark ? 'text-slate-300' : 'text-black'}`}>
                          {signer.papel}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold ${
                            signer.tipo === 'testemunha'
                              ? (isDark
                                  ? 'bg-[#FE5301]/20 text-[#FF7A33] border border-[#FE5301]/30'
                                  : 'bg-orange-100 text-[#D44200] border border-orange-300')
                              : (isDark
                                  ? 'bg-white/[0.1] text-white'
                                  : 'bg-slate-200 text-black')
                          }`}>
                            {signer.tipo === 'testemunha' ? 'Testemunha' : 'Legal'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1.5 font-bold ${
                            isDark ? 'text-[#4CC38A]' : 'text-emerald-700'
                          }`}>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Assinado
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 5. Alertas & Anomalias */}
          {activeTab === 'anomalias' && (
            <div className="space-y-4">
              <div>
                <h4 className={`font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-black'}`}>
                  <AlertTriangle className="w-4 h-4 text-[#FE5301]" />
                  <span>Auditoria de Conformidade e Riscos Jurídicos</span>
                </h4>
                <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Pontos detectados pelo motor que demandam ação corretiva ou aditamento.
                </p>
              </div>

              {contract.anomalias && contract.anomalias.length > 0 ? (
                <ContractAnomalyBadge anomalias={contract.anomalias} />
              ) : (
                <div className={`text-center py-10 border rounded-2xl ${
                  isDark ? 'bg-[#30A46C]/10 border-[#30A46C]/25' : 'bg-emerald-50 border-emerald-200'
                }`}>
                  <CheckCircle2 className="w-10 h-10 text-[#30A46C] mx-auto mb-2" />
                  <p className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>Instrumento em Plena Conformidade!</p>
                  <p className={`text-xs mt-1 ${isDark ? 'text-[#9DE8C2]' : 'text-emerald-800'}`}>
                    Nenhuma anomalia, inconsistência de datas ou falta de testemunhas detectada.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 6. Texto Bruto */}
          {activeTab === 'texto' && contract.textoOriginal && (
            <div className="space-y-2">
              <span className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-700'}`}>
                Conteúdo textual extraído:
              </span>
              <pre className={`p-5 rounded-2xl text-[11px] font-mono whitespace-pre-wrap overflow-x-auto max-h-[380px] border ${
                isDark
                  ? 'bg-[#0A0C12] text-slate-300 border-white/[0.08]'
                  : 'bg-slate-50 text-black border-slate-200'
              }`}>
                {contract.textoOriginal}
              </pre>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className={`shrink-0 p-4 sm:p-5 pb-safe border-t flex items-center justify-between ${
          isDark ? 'border-white/[0.08] bg-[#0E1017]' : 'border-slate-200 bg-slate-50'
        }`}>
          <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Registrado em {formatDate(contract.dataUpload)}
          </div>
          <button
            onClick={onClose}
            className={`px-5 py-2.5 text-xs font-bold rounded-xl transition ${
              isDark
                ? 'bg-white/[0.08] hover:bg-white/[0.15] text-white'
                : 'bg-slate-200 hover:bg-slate-300 text-slate-900'
            }`}
          >
            Fechar Ficha
          </button>
        </div>
      </div>
    </div>
  );
};
