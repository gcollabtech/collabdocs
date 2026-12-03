'use client';

import React, { useState, useRef } from 'react';
import { Contract, ContractParty, ContractType } from '@/types/contract';
import { Company, getCompanyDisplayName } from '@/types/company';
import { ALL_CONTRACT_TYPES } from '@/lib/accessControl';
import { SAMPLE_CONTRACTS } from './SampleContracts';
import { ContractAnomalyBadge } from './ContractAnomalyBadge';
import { CONTRACT_TYPE_LABELS, PARTY_ROLE_LABELS } from '@/lib/mockData';
import { detectContractAnomalies } from '@/lib/contractExtractor';
import { useTheme } from '@/contexts/ThemeContext';
import { 
  X, 
  UploadCloud, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  Loader2, 
  FileUp, 
  Calendar, 
  DollarSign, 
  Users, 
  ShieldCheck,
  ArrowRight,
  Plus,
  Trash2,
  Building2
} from 'lucide-react';

interface ContractUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveContract: (contract: Contract) => void;
  companies: Company[];
  allowedContractTypes?: ContractType[];
  requireCompanySelection?: boolean;
}

export const ContractUploadModal: React.FC<ContractUploadModalProps> = ({
  isOpen,
  onClose,
  onSaveContract,
  companies,
  allowedContractTypes,
  requireCompanySelection = false
}) => {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<'upload' | 'samples' | 'paste'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [extractedResult, setExtractedResult] = useState<Partial<Contract> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeCompanies = companies.filter(c => c.status === 'ativo');
  const availableTypes =
    allowedContractTypes && allowedContractTypes.length > 0
      ? allowedContractTypes
      : ALL_CONTRACT_TYPES;

  const applyCompanyDefaults = (raw: Partial<Contract>): Partial<Contract> => {
    const next = { ...raw };
    // Se a empresa prevista não está nas empresas permitidas deste usuário, ajustar
    if (next.companyId && !activeCompanies.some(c => c.id === next.companyId)) {
      next.companyId = undefined;
      next.companyName = undefined;
      next.companyCnpj = undefined;
      next.companyMatchConfidence = undefined;
      next.companyMatchReason = undefined;
    }
    if (!next.companyId && requireCompanySelection && activeCompanies.length === 1) {
      next.companyId = activeCompanies[0].id;
      next.companyName = getCompanyDisplayName(activeCompanies[0]);
      next.companyCnpj = activeCompanies[0].cnpj;
      next.companyMatchConfidence = 'manual';
    }
    if (next.tipo && !availableTypes.includes(next.tipo)) {
      next.tipo = availableTypes[0] || 'prestacao_servicos';
    }
    return next;
  };

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      processFile(selected);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const dropped = e.dataTransfer.files[0];
      setFile(dropped);
      processFile(dropped);
    }
  };

  const processFile = async (uploadedFile: File) => {
    setIsLoading(true);
    setError(null);
    setExtractedResult(null);

    try {
      const formData = new FormData();
      formData.append('file', uploadedFile);

      const res = await fetch('/api/extract', {
        method: 'POST',
        body: formData
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Falha ao processar arquivo');
      }

      setExtractedResult(applyCompanyDefaults(json.data));
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Erro ao extrair dados do contrato.');
    } finally {
      setIsLoading(false);
    }
  };

  const processText = async (text: string, title?: string) => {
    setIsLoading(true);
    setError(null);
    setExtractedResult(null);

    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          fileName: title || 'Contrato_Importado.txt'
        })
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Falha ao processar texto');
      }

      setExtractedResult(applyCompanyDefaults(json.data));
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Erro ao processar contrato.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmSave = () => {
    if (!extractedResult) return;

    if (requireCompanySelection && !extractedResult.companyId) {
      setError('Selecione a Empresa / Filial vinculada a este contrato antes de salvar.');
      return;
    }

    const tipo = extractedResult.tipo || availableTypes[0] || 'prestacao_servicos';
    const valores = extractedResult.valores || { moeda: 'BRL' };
    const prazos = extractedResult.prazos || {
      dataContrato: new Date().toISOString().split('T')[0],
      dataInicio: new Date().toISOString().split('T')[0],
      prazoDeterminado: false,
      renovacaoAutomatica: false
    };
    const partes = (extractedResult.partes || []).filter(p => p.nome.trim().length > 0 || p.documento.trim().length > 0);
    const assinantesETestemunhas = extractedResult.assinantesETestemunhas || [];
    const anomalias = detectContractAnomalies(tipo, prazos, valores, partes, assinantesETestemunhas);
    const selectedCompany = activeCompanies.find(c => c.id === extractedResult.companyId);

    const fullContract: Contract = {
      id: `ct-${Date.now()}`,
      companyId: selectedCompany?.id,
      companyName: selectedCompany ? getCompanyDisplayName(selectedCompany) : undefined,
      companyCnpj: selectedCompany?.cnpj,
      companyMatchConfidence: extractedResult.companyMatchConfidence,
      companyMatchReason: extractedResult.companyMatchReason,
      titulo: extractedResult.titulo || 'Contrato Importado',
      numeroContrato: extractedResult.numeroContrato || `CTR-${Math.floor(1000 + Math.random() * 9000)}`,
      tipo,
      status: extractedResult.status || 'vigente',
      resumo: extractedResult.resumo || 'Contrato analisado e importado via OCR/IA.',
      dataContrato: extractedResult.dataContrato || new Date().toISOString().split('T')[0],
      validade: extractedResult.validade || 'Indeterminado',
      valores,
      prazos,
      partes,
      assinantesETestemunhas,
      topicos: extractedResult.topicos,
      anomalias,
      diasParaVencer: extractedResult.diasParaVencer,
      dataUpload: new Date().toISOString().split('T')[0],
      nomeArquivoOriginal: file?.name || 'documento_importado.txt',
      tamanhoArquivo: file?.size,
      textoOriginal: extractedResult.textoOriginal
    };

    onSaveContract(fullContract);
    onClose();
  };

  const handleUpdateParty = (idx: number, field: keyof ContractParty, value: string) => {
    if (!extractedResult) return;
    const updatedParties = [...(extractedResult.partes || [])];
    if (!updatedParties[idx]) return;
    updatedParties[idx] = { ...updatedParties[idx], [field]: value };
    setExtractedResult({ ...extractedResult, partes: updatedParties });
  };

  const handleAddParty = () => {
    if (!extractedResult) return;
    const isRental = extractedResult.tipo === 'aluguel_residencial' || extractedResult.tipo === 'aluguel_comercial';
    const currentParties = extractedResult.partes || [];
    const defaultRole: ContractParty['tipoPapel'] = isRental
      ? (currentParties.some(p => p.tipoPapel === 'locador') ? 'locatario' : 'locador')
      : (currentParties.some(p => p.tipoPapel === 'contratante') ? 'contratada' : 'contratante');
    setExtractedResult({
      ...extractedResult,
      partes: [
        ...currentParties,
        {
          id: `party-${Date.now()}`,
          nome: '',
          documento: '',
          tipoPapel: defaultRole
        }
      ]
    });
  };

  const handleRemoveParty = (idx: number) => {
    if (!extractedResult) return;
    const updatedParties = (extractedResult.partes || []).filter((_, i) => i !== idx);
    setExtractedResult({ ...extractedResult, partes: updatedParties });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className={`w-full max-w-4xl h-[100dvh] sm:h-auto sm:max-h-[90vh] rounded-none sm:rounded-3xl shadow-2xl border-0 sm:border overflow-hidden flex flex-col transition-colors ${
        isDark ? 'bg-[#12141C] text-slate-100 border-white/[0.1]' : 'bg-white text-slate-800 border-slate-200'
      }`}>
        {/* Header */}
        <div className={`shrink-0 p-4 sm:p-6 pt-safe border-b flex items-center justify-between ${
          isDark ? 'border-white/[0.08] bg-[#0E1017]' : 'border-slate-100 bg-slate-50'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FE5301]/20 text-[#FE5301] border border-[#FE5301]/30 flex items-center justify-center shadow-lg shadow-[#FE5301]/10">
              <Sparkles className="w-5 h-5 text-[#FE5301]" />
            </div>
            <div>
              <h2 className={`text-base font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Importador &amp; Extrator de Contratos
              </h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Processamento automatizado de variáveis e detecção de irregularidades.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-xl transition ${
              isDark ? 'text-slate-400 hover:text-white hover:bg-white/[0.05]' : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 min-h-0 flex-1 overflow-y-auto overscroll-contain space-y-5 sm:space-y-6">
          {/* Method selector tabs */}
          {!extractedResult && (
            <div className="flex border-b border-white/[0.08] gap-4 sm:gap-6 text-xs font-bold overflow-x-auto whitespace-nowrap">
              <button
                onClick={() => setActiveTab('upload')}
                className={`pb-3 flex items-center gap-2 border-b-2 transition ${
                  activeTab === 'upload'
                    ? 'border-[#FE5301] text-[#FF7A33]'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <UploadCloud className="w-4 h-4" />
                Upload de Arquivo (PDF / DOCX)
              </button>
              <button
                onClick={() => setActiveTab('samples')}
                className={`pb-3 flex items-center gap-2 border-b-2 transition ${
                  activeTab === 'samples'
                    ? 'border-[#FE5301] text-[#FF7A33]'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-4 h-4 text-[#FF7A33]" />
                Modelos de Demonstração (1 Clique)
              </button>
              <button
                onClick={() => setActiveTab('paste')}
                className={`pb-3 flex items-center gap-2 border-b-2 transition ${
                  activeTab === 'paste'
                    ? 'border-[#FE5301] text-[#FF7A33]'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-4 h-4" />
                Colar Texto do Contrato
              </button>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-2xl bg-[#E5484D]/10 border border-[#E5484D]/30 text-[#FFB3B6] text-xs flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#E5484D] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">Falha ao processar contrato</p>
                <p className="mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="text-center py-16 space-y-4">
              <Loader2 className="w-10 h-10 text-[#FF7A33] animate-spin mx-auto" />
              <p className="text-base font-bold text-white">
                Processando documento e extraindo variáveis...
              </p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Separando datas, vigência, valores, prazos, qualificações de partes, assinantes e checando conformidade.
              </p>
            </div>
          )}

          {/* Extracted Preview Screen */}
          {extractedResult && !isLoading && (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-[#FE5301]/10 border border-[#FE5301]/30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#FF7A33]" />
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Extração Concluída com Sucesso!
                    </h3>
                    <p className="text-xs text-slate-300">
                      Revise os campos variáveis abaixo antes de salvar na carteira ativa.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setExtractedResult(null);
                    setFile(null);
                  }}
                  className="text-xs text-[#FF7A33] hover:underline font-bold"
                >
                  Importar outro
                </button>
              </div>

              {/* Title & Type Header */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Título do Instrumento</label>
                  <input
                    type="text"
                    value={extractedResult.titulo || ''}
                    onChange={(e) => setExtractedResult({ ...extractedResult, titulo: e.target.value })}
                    className="w-full text-xs font-bold px-3.5 py-2.5 bg-[#181B26] border border-white/[0.08] rounded-xl text-white focus:outline-none focus:border-[#FE5301]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Modelo Identificado</label>
                  <select
                    value={extractedResult.tipo || availableTypes[0] || 'prestacao_servicos'}
                    onChange={(e) => setExtractedResult({ ...extractedResult, tipo: e.target.value as ContractType })}
                    className="w-full text-xs font-semibold px-3.5 py-2.5 bg-[#181B26] border border-white/[0.08] rounded-xl text-white focus:outline-none focus:border-[#FE5301]"
                  >
                    {availableTypes.map(type => (
                      <option key={type} value={type}>
                        {CONTRACT_TYPE_LABELS[type] || type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Empresa / Filial Vinculada (Previsão Automática + Seleção Manual) */}
              <div className="p-4 rounded-2xl border border-[#FE5301]/30 bg-[#181B26] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-white flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#FE5301]" />
                    <span>Empresa / Filial Vinculada {requireCompanySelection ? '*' : ''}</span>
                  </label>
                  {extractedResult.companyId && extractedResult.companyMatchConfidence && extractedResult.companyMatchConfidence !== 'manual' ? (
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      <Sparkles className="w-3 h-3" />
                      Identificada automaticamente ({extractedResult.companyMatchConfidence})
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-slate-400">
                      {activeCompanies.length > 0
                        ? 'Nenhuma filial prevista automaticamente — selecione abaixo'
                        : 'Cadastre empresas/filiais no menu Administração para vincular'}
                    </span>
                  )}
                </div>

                <select
                  value={extractedResult.companyId || ''}
                  onChange={(e) => {
                    const selectedId = e.target.value || undefined;
                    const comp = activeCompanies.find(c => c.id === selectedId);
                    setExtractedResult({
                      ...extractedResult,
                      companyId: selectedId,
                      companyName: comp ? getCompanyDisplayName(comp) : undefined,
                      companyCnpj: comp?.cnpj,
                      companyMatchConfidence: selectedId ? 'manual' : undefined,
                      companyMatchReason: selectedId ? 'Vinculada manualmente na revisão' : undefined
                    });
                  }}
                  className="w-full text-xs font-semibold px-3.5 py-2.5 bg-[#12141C] border border-white/[0.1] rounded-xl text-white focus:outline-none focus:border-[#FE5301]"
                >
                  <option value="">— Sem empresa/filial vinculada —</option>
                  {activeCompanies.map(comp => (
                    <option key={comp.id} value={comp.id}>
                      {getCompanyDisplayName(comp)} ({comp.cnpj})
                    </option>
                  ))}
                </select>

                {extractedResult.companyMatchReason && (
                  <p className="text-[11px] text-slate-400">
                    Critério: <strong className="text-slate-200">{extractedResult.companyMatchReason}</strong>
                  </p>
                )}
              </div>

              {/* Variables Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Datas e Prazos */}
                <div className="p-4.5 rounded-2xl border border-white/[0.06] bg-[#181B26] space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-white/[0.06] pb-2.5">
                    <Calendar className="w-4 h-4 text-[#FF7A33]" />
                    <span>Data do Contrato &amp; Validade</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Celebração:</span>
                      <strong className="text-white">{extractedResult.dataContrato || 'Não detectada'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Validade / Fim:</span>
                      <strong className="text-white">{extractedResult.validade || 'Indeterminado'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Duração Estimada:</span>
                      <span className="text-slate-300 font-semibold">{extractedResult.prazos?.duracaoMeses || 12} meses</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Aviso Prévio:</span>
                      <span className="text-slate-300 font-semibold">{extractedResult.prazos?.diasAvisoPrevio || 30} dias</span>
                    </div>
                  </div>
                </div>

                {/* 2. Valores e Finanças (Editáveis na Revisão) */}
                <div className="p-4.5 rounded-2xl border border-white/[0.06] bg-[#181B26] space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-white/[0.06] pb-2.5">
                    <DollarSign className="w-4 h-4 text-[#FF7A33]" />
                    <span>Valores &amp; Reajuste</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="text-slate-400 block text-[11px] mb-1">Valor Mensal / Aluguel (R$):</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={extractedResult.valores?.valorMensal ?? ''}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const parsed = raw === '' ? undefined : parseFloat(raw);
                          const duracao = extractedResult.prazos?.duracaoMeses || 12;
                          setExtractedResult({
                            ...extractedResult,
                            valores: {
                              ...(extractedResult.valores || { moeda: 'BRL' }),
                              valorMensal: parsed,
                              valorTotal: parsed !== undefined ? Math.round(parsed * duracao * 100) / 100 : extractedResult.valores?.valorTotal
                            }
                          });
                        }}
                        placeholder="Ex: 3500.00"
                        className="w-full px-2.5 py-1.5 bg-[#12141C] border border-white/[0.1] rounded-lg text-[#FF7A33] font-black text-xs focus:outline-none focus:border-[#FE5301]"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block text-[11px] mb-1">Valor Total Estimado (R$):</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={extractedResult.valores?.valorTotal ?? ''}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const parsed = raw === '' ? undefined : parseFloat(raw);
                          setExtractedResult({
                            ...extractedResult,
                            valores: {
                              ...(extractedResult.valores || { moeda: 'BRL' }),
                              valorTotal: parsed
                            }
                          });
                        }}
                        placeholder="Ex: 42000.00"
                        className="w-full px-2.5 py-1.5 bg-[#12141C] border border-white/[0.1] rounded-lg text-white font-bold text-xs focus:outline-none focus:border-[#FE5301]"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block text-[11px] mb-1">Índice de Reajuste:</label>
                      <select
                        value={extractedResult.valores?.indiceReajuste || 'Sem reajuste'}
                        onChange={(e) =>
                          setExtractedResult({
                            ...extractedResult,
                            valores: {
                              ...(extractedResult.valores || { moeda: 'BRL' }),
                              indiceReajuste: e.target.value as any
                            }
                          })
                        }
                        className="w-full px-2.5 py-1.5 bg-[#12141C] border border-white/[0.1] rounded-lg text-white font-semibold text-xs focus:outline-none focus:border-[#FE5301]"
                      >
                        <option value="IPCA">IPCA</option>
                        <option value="IGP-M">IGP-M</option>
                        <option value="INPC">INPC</option>
                        <option value="FIPE">FIPE</option>
                        <option value="Sem reajuste">Sem reajuste</option>
                        <option value="Outro">Outro</option>
                      </select>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px] mb-1">Forma de Pagamento:</span>
                      <span className="text-slate-300 block py-1.5 truncate">{extractedResult.valores?.formaPagamento || 'Boleto / Transferência'}</span>
                    </div>
                  </div>
                </div>

                {/* 3. Partes (Contratantes / Contratados / Locador / Locatário) */}
                <div className="p-4.5 rounded-2xl border border-white/[0.06] bg-[#181B26] space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-white border-b border-white/[0.06] pb-2.5">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#FF7A33]" />
                      <span>Partes (Contratantes / Locador / Locatário)</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddParty}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-[#FF7A33] hover:text-white bg-[#FE5301]/15 hover:bg-[#FE5301] px-2 py-1 rounded-lg transition"
                    >
                      <Plus className="w-3 h-3" />
                      Adicionar
                    </button>
                  </div>
                  <div className="space-y-2.5 text-xs max-h-56 overflow-y-auto pr-1">
                    {extractedResult.partes && extractedResult.partes.length > 0 ? (
                      extractedResult.partes.map((p, idx) => (
                        <div key={p.id || idx} className="bg-[#12141C] p-2.5 rounded-xl border border-white/[0.06] space-y-1.5">
                          <div className="flex items-center gap-2">
                            <select
                              value={p.tipoPapel}
                              onChange={(e) => handleUpdateParty(idx, 'tipoPapel', e.target.value)}
                              className="text-[10px] font-extrabold uppercase bg-[#FE5301]/15 text-[#FF7A33] border border-[#FE5301]/30 rounded-lg px-2 py-1 focus:outline-none"
                            >
                              {Object.entries(PARTY_ROLE_LABELS).map(([roleKey, roleLabel]) => (
                                <option key={roleKey} value={roleKey} className="bg-[#12141C] text-white">
                                  {roleLabel}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={p.nome}
                              onChange={(e) => handleUpdateParty(idx, 'nome', e.target.value)}
                              placeholder="Nome / Razão Social"
                              className="flex-1 min-w-0 px-2 py-1 bg-[#181B26] border border-white/[0.08] rounded-lg text-white font-bold text-xs focus:outline-none focus:border-[#FE5301]"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveParty(idx)}
                              title="Remover parte"
                              className="p-1 text-slate-400 hover:text-[#FF6369] transition shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={p.documento}
                            onChange={(e) => handleUpdateParty(idx, 'documento', e.target.value)}
                            placeholder="CPF ou CNPJ"
                            className="w-full px-2 py-1 bg-[#181B26] border border-white/[0.06] rounded-lg text-[11px] text-slate-300 font-mono focus:outline-none focus:border-[#FE5301]"
                          />
                        </div>
                      ))
                    ) : (
                      <span className="text-slate-500 text-xs">Nenhuma parte qualificada</span>
                    )}
                  </div>
                </div>

                {/* 4. Assinantes e Testemunhas */}
                <div className="p-4.5 rounded-2xl border border-white/[0.06] bg-[#181B26] space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-white/[0.06] pb-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#FF7A33]" />
                    <span>Assinantes &amp; Testemunhas</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    {extractedResult.assinantesETestemunhas && extractedResult.assinantesETestemunhas.length > 0 ? (
                      extractedResult.assinantesETestemunhas.map((s, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-[#12141C] p-2.5 rounded-xl border border-white/[0.05]">
                          <div>
                            <span className="font-bold text-white">{s.nome}</span>
                            <span className="text-[10px] text-slate-400 block font-mono">{s.documento}</span>
                          </div>
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                            s.tipo === 'testemunha' ? 'bg-[#FE5301]/20 text-[#FF7A33]' : 'bg-white/[0.08] text-white'
                          }`}>
                            {s.tipo === 'testemunha' ? 'Testemunha' : 'Legal'}
                          </span>
                        </div>
                      ))
                    ) : (
                      <span className="text-slate-500 text-xs">Nenhum signatário detectado</span>
                    )}
                  </div>
                </div>
              </div>

              {/* 4.5 Quadro Resumo - Principais Tópicos Separados */}
              {extractedResult.topicos && extractedResult.topicos.length > 0 && (
                <div className="p-5 rounded-2xl border border-[#FE5301]/25 bg-[#181B26] space-y-3">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                    <span className="text-xs font-bold text-white flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#FE5301]" />
                      <span>Quadro Resumo — Principais Tópicos Separados</span>
                    </span>
                    <span className="text-[11px] text-[#FF7A33] font-semibold">
                      {extractedResult.topicos.length} tópico(s) identificado(s)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {extractedResult.topicos.map((t, idx) => (
                      <div
                        key={t.chave || idx}
                        className="p-3 rounded-xl bg-[#12141C] border border-white/[0.06] space-y-1"
                      >
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF7A33] block">
                          {t.titulo}
                        </span>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          {t.conteudo}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. Alertas & Anomalias */}
              <div className="p-5 rounded-2xl border border-white/[0.06] bg-[#181B26] space-y-3">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                  <span className="text-xs font-bold text-white flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#FE5301]" />
                    <span>Auditoria de Conformidade (Itens Fora do Padrão)</span>
                  </span>
                  <span className="text-[11px] text-[#FF7A33] font-semibold">
                    {extractedResult.anomalias?.length || 0} inconsistência(s)
                  </span>
                </div>
                <ContractAnomalyBadge anomalias={extractedResult.anomalias || []} />
              </div>
            </div>
          )}

          {/* Tab 1: Upload Drag & Drop */}
          {!extractedResult && !isLoading && activeTab === 'upload' && (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-white/[0.12] hover:border-[#FE5301] bg-[#181B26]/50 hover:bg-[#181B26] rounded-3xl p-12 text-center cursor-pointer transition space-y-4 group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.doc,.txt"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-16 h-16 rounded-2xl bg-[#FE5301]/15 text-[#FF7A33] flex items-center justify-center mx-auto border border-[#FE5301]/30 group-hover:scale-105 transition">
                <FileUp className="w-8 h-8" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  Arraste e solte o contrato aqui, ou clique para fazer upload
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Formatos aceitos: <strong>PDF, DOCX, TXT</strong>
                </p>
              </div>
              <div className="pt-2">
                <span className="text-[11px] font-bold text-[#FF7A33] bg-[#FE5301]/15 px-3.5 py-1.5 rounded-full border border-[#FE5301]/30">
                  ⚡ O motor fará a leitura e auditoria de variáveis instantaneamente
                </span>
              </div>
            </div>
          )}

          {/* Tab 2: Sample Contracts for 1-Click Test */}
          {!extractedResult && !isLoading && activeTab === 'samples' && (
            <div className="space-y-3.5">
              <p className="text-xs text-slate-400">
                Selecione um contrato pré-configurado para simular a importação e leitura automática:
              </p>
              <div className="grid grid-cols-1 gap-3">
                {SAMPLE_CONTRACTS.map((sample) => (
                  <div
                    key={sample.id}
                    onClick={() => processText(sample.content, `${sample.name}.txt`)}
                    className="p-4.5 rounded-2xl border border-white/[0.08] hover:border-[#FE5301] bg-[#181B26]/60 hover:bg-[#1E2230] cursor-pointer transition flex items-center justify-between group"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#FE5301]/20 text-[#FF7A33] border border-[#FE5301]/30">
                          {sample.type}
                        </span>
                        <h4 className="text-sm font-bold text-white group-hover:text-[#FF7A33] transition">
                          {sample.name}
                        </h4>
                      </div>
                      <p className="text-xs text-slate-400">{sample.description}</p>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-bold text-[#FF7A33] group-hover:translate-x-1 transition">
                      <span>Testar Leitura</span>
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 3: Paste Raw Text */}
          {!extractedResult && !isLoading && activeTab === 'paste' && (
            <div className="space-y-3.5">
              <label className="text-xs font-bold text-slate-300 block">
                Cole a íntegra do contrato ou as cláusulas principais:
              </label>
              <textarea
                rows={10}
                placeholder="INSTRUMENTO PARTICULAR DE CONTRATO... CLÁUSULA PRIMEIRA..."
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                className="w-full text-xs font-mono p-4 bg-[#181B26] border border-white/[0.08] rounded-2xl text-slate-200 focus:outline-none focus:border-[#FE5301]"
              />
              <button
                disabled={!pastedText.trim()}
                onClick={() => processText(pastedText, 'Contrato_Colado.txt')}
                className="w-full py-3 bg-[#FE5301] hover:bg-[#FF7A33] disabled:bg-slate-800 text-black text-xs font-extrabold rounded-xl transition"
              >
                Analisar Texto com Extrator
              </button>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className={`shrink-0 p-4 sm:p-5 pb-safe border-t flex items-center justify-between ${
          isDark ? 'border-white/[0.08] bg-[#0E1017]' : 'border-slate-200 bg-slate-50'
        }`}>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white transition"
          >
            Cancelar
          </button>

          {extractedResult && (
            <button
              onClick={handleConfirmSave}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FE5301] hover:bg-[#FF7A33] text-black text-xs font-black rounded-xl shadow-lg shadow-[#FE5301]/25 transition"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Gravar na Carteira Ativa</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
