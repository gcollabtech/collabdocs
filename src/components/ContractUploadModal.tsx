'use client';

import React, { useState, useRef } from 'react';
import { Contract } from '@/types/contract';
import { SAMPLE_CONTRACTS } from './SampleContracts';
import { ContractAnomalyBadge } from './ContractAnomalyBadge';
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
  ArrowRight
} from 'lucide-react';

interface ContractUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveContract: (contract: Contract) => void;
}

export const ContractUploadModal: React.FC<ContractUploadModalProps> = ({
  isOpen,
  onClose,
  onSaveContract
}) => {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<'upload' | 'samples' | 'paste'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [extractedResult, setExtractedResult] = useState<Partial<Contract> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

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

      setExtractedResult(json.data);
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

      setExtractedResult(json.data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Erro ao processar contrato.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmSave = () => {
    if (!extractedResult) return;

    const fullContract: Contract = {
      id: `ct-${Date.now()}`,
      titulo: extractedResult.titulo || 'Contrato Importado',
      numeroContrato: extractedResult.numeroContrato || `CTR-${Math.floor(1000 + Math.random() * 9000)}`,
      tipo: extractedResult.tipo || 'prestacao_servicos',
      status: extractedResult.status || 'vigente',
      resumo: extractedResult.resumo || 'Contrato analisado e importado via OCR/IA.',
      dataContrato: extractedResult.dataContrato || new Date().toISOString().split('T')[0],
      validade: extractedResult.validade || 'Indeterminado',
      valores: extractedResult.valores || { moeda: 'BRL' },
      prazos: extractedResult.prazos || {
        dataContrato: new Date().toISOString().split('T')[0],
        dataInicio: new Date().toISOString().split('T')[0],
        prazoDeterminado: false,
        renovacaoAutomatica: false
      },
      partes: extractedResult.partes || [],
      assinantesETestemunhas: extractedResult.assinantesETestemunhas || [],
      anomalias: extractedResult.anomalias || [],
      diasParaVencer: extractedResult.diasParaVencer,
      dataUpload: new Date().toISOString().split('T')[0],
      nomeArquivoOriginal: file?.name || 'documento_importado.txt'
    };

    onSaveContract(fullContract);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className={`w-full max-w-4xl rounded-3xl shadow-2xl border overflow-hidden flex flex-col max-h-[90vh] transition-colors ${
        isDark ? 'bg-[#12141C] text-slate-100 border-white/[0.1]' : 'bg-white text-slate-800 border-slate-200'
      }`}>
        {/* Header */}
        <div className={`p-6 border-b flex items-center justify-between ${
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
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Method selector tabs */}
          {!extractedResult && (
            <div className="flex border-b border-white/[0.08] gap-6 text-xs font-bold">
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
                    value={extractedResult.tipo || 'prestacao_servicos'}
                    onChange={(e) => setExtractedResult({ ...extractedResult, tipo: e.target.value as any })}
                    className="w-full text-xs font-semibold px-3.5 py-2.5 bg-[#181B26] border border-white/[0.08] rounded-xl text-white focus:outline-none focus:border-[#FE5301]"
                  >
                    <option value="trabalho_clt">Trabalho (CLT)</option>
                    <option value="trabalho_pj">Trabalho (PJ)</option>
                    <option value="aluguel_residencial">Aluguel Residencial</option>
                    <option value="aluguel_comercial">Aluguel Comercial</option>
                    <option value="temporario">Temporário</option>
                    <option value="prestacao_servicos">Prestação de Serviços</option>
                    <option value="fornecimento">Fornecimento</option>
                    <option value="nda">NDA / Sigilo</option>
                  </select>
                </div>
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

                {/* 2. Valores e Finanças */}
                <div className="p-4.5 rounded-2xl border border-white/[0.06] bg-[#181B26] space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-white/[0.06] pb-2.5">
                    <DollarSign className="w-4 h-4 text-[#FF7A33]" />
                    <span>Valores &amp; Reajuste</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Valor Mensal:</span>
                      <strong className="text-[#FF7A33] font-black text-sm">
                        {extractedResult.valores?.valorMensal 
                          ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(extractedResult.valores.valorMensal)
                          : 'Não especificado'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Índice de Reajuste:</span>
                      <strong className="text-white">
                        {extractedResult.valores?.indiceReajuste || 'Sem reajuste'}
                      </strong>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[11px]">Forma de Pagamento:</span>
                      <span className="text-slate-300">{extractedResult.valores?.formaPagamento || 'Boleto / Transferência'}</span>
                    </div>
                  </div>
                </div>

                {/* 3. Partes */}
                <div className="p-4.5 rounded-2xl border border-white/[0.06] bg-[#181B26] space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-white/[0.06] pb-2.5">
                    <Users className="w-4 h-4 text-[#FF7A33]" />
                    <span>Partes Qualificadas</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    {extractedResult.partes && extractedResult.partes.length > 0 ? (
                      extractedResult.partes.map((p, idx) => (
                        <div key={idx} className="bg-[#12141C] p-2.5 rounded-xl border border-white/[0.05]">
                          <div className="font-bold text-white">{p.nome}</div>
                          <div className="text-[11px] text-slate-400 font-mono">Doc: {p.documento || 'Sem CPF/CNPJ'}</div>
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
        <div className="p-5 border-t border-white/[0.08] bg-[#0E1017] flex items-center justify-between">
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
