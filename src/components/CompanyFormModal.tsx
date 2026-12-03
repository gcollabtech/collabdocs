'use client';

import React, { useState, useEffect } from 'react';
import { Company, CompanyUnitType, formatCnpj, normalizeCnpjDigits } from '@/types/company';
import { useTheme } from '@/contexts/ThemeContext';
import {
  X,
  Building2,
  MapPin,
  FileBadge,
  AlertCircle,
  CheckCircle2,
  Loader2
} from 'lucide-react';

interface CompanyFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    cnpj: string;
    razaoSocial: string;
    nomeFantasia?: string;
    endereco: string;
    tipoUnidade: CompanyUnitType;
    status: 'ativo' | 'inativo';
  }) => Promise<{ success: boolean; error?: string }>;
  companyToEdit?: Company | null;
}

export const CompanyFormModal: React.FC<CompanyFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  companyToEdit
}) => {
  const { isDark } = useTheme();
  const isEditing = Boolean(companyToEdit);

  const [cnpj, setCnpj] = useState('');
  const [razaoSocial, setRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [endereco, setEndereco] = useState('');
  const [tipoUnidade, setTipoUnidade] = useState<CompanyUnitType>('filial');
  const [status, setStatus] = useState<'ativo' | 'inativo'>('ativo');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (companyToEdit) {
      setCnpj(formatCnpj(companyToEdit.cnpj));
      setRazaoSocial(companyToEdit.razaoSocial);
      setNomeFantasia(companyToEdit.nomeFantasia || '');
      setEndereco(companyToEdit.endereco);
      setTipoUnidade(companyToEdit.tipoUnidade || 'filial');
      setStatus(companyToEdit.status || 'ativo');
    } else {
      setCnpj('');
      setRazaoSocial('');
      setNomeFantasia('');
      setEndereco('');
      setTipoUnidade('filial');
      setStatus('ativo');
    }
    setError(null);
    setIsSaving(false);
  }, [companyToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (normalizeCnpjDigits(cnpj).length !== 14) {
      setError('Informe um CNPJ válido com 14 dígitos.');
      return;
    }

    if (!razaoSocial.trim()) {
      setError('A Razão Social é obrigatória.');
      return;
    }

    if (!endereco.trim()) {
      setError('O Endereço completo é obrigatório.');
      return;
    }

    setIsSaving(true);
    try {
      const result = await onSave({
        cnpj: formatCnpj(cnpj),
        razaoSocial: razaoSocial.trim(),
        nomeFantasia: nomeFantasia.trim() || undefined,
        endereco: endereco.trim(),
        tipoUnidade,
        status
      });

      if (result.success) {
        onClose();
      } else {
        setError(result.error || 'Erro ao gravar empresa/filial no banco de dados.');
      }
    } catch {
      setError('Falha de comunicação com o servidor ao salvar a empresa/filial.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className={`w-full max-w-xl h-[100dvh] sm:h-auto sm:max-h-[92vh] rounded-none sm:rounded-3xl shadow-2xl border-0 sm:border overflow-hidden flex flex-col transition-colors ${
        isDark ? 'bg-[#12141D] text-slate-100 border-white/[0.1]' : 'bg-white text-slate-800 border-slate-200'
      }`}>
        {/* Header */}
        <div className={`shrink-0 p-4 sm:p-6 pt-safe border-b flex items-center justify-between ${
          isDark ? 'border-white/[0.08] bg-[#0E1017]' : 'border-slate-100 bg-slate-50'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FE5301]/15 text-[#FE5301] border border-[#FE5301]/30 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className={`text-base font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {isEditing ? 'Editar Empresa / Filial' : 'Cadastrar Empresa / Filial'}
              </h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                O CNPJ e a Razão Social serão usados para vincular contratos automaticamente.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSaving}
            className={`p-2 rounded-xl transition ${
              isDark ? 'text-slate-400 hover:text-white hover:bg-white/[0.05]' : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 min-h-0 flex-1 overflow-y-auto space-y-4 text-xs">
          {error && (
            <div className="p-3.5 rounded-xl bg-[#E5484D]/15 border border-[#E5484D]/30 text-[#FF6369] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#E5484D] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* CNPJ e Tipo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                CNPJ *
              </label>
              <div className="relative">
                <FileBadge className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  placeholder="00.000.000/0000-00"
                  value={cnpj}
                  onChange={(e) => setCnpj(formatCnpj(e.target.value))}
                  maxLength={18}
                  className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl font-mono font-semibold focus:outline-none focus:border-[#FE5301] transition ${
                    isDark
                      ? 'bg-[#181B26] border-white/[0.08] text-white placeholder-slate-500'
                      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Tipo de Unidade
              </label>
              <select
                value={tipoUnidade}
                onChange={(e) => setTipoUnidade(e.target.value as CompanyUnitType)}
                className={`w-full px-3.5 py-2.5 border rounded-xl font-semibold focus:outline-none focus:border-[#FE5301] transition ${
                  isDark
                    ? 'bg-[#181B26] border-white/[0.08] text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              >
                <option value="matriz">Matriz</option>
                <option value="filial">Filial</option>
              </select>
            </div>
          </div>

          {/* Razão Social */}
          <div className="space-y-1.5">
            <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Razão Social *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Grupo Collab Tecnologia e Serviços Ltda."
              value={razaoSocial}
              onChange={(e) => setRazaoSocial(e.target.value)}
              className={`w-full px-3.5 py-2.5 border rounded-xl font-medium focus:outline-none focus:border-[#FE5301] transition ${
                isDark
                  ? 'bg-[#181B26] border-white/[0.08] text-white placeholder-slate-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
              }`}
            />
          </div>

          {/* Nome Fantasia / Apelido da Filial */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Nome Fantasia / Identificação da Filial (Opcional)
              </label>
              <input
                type="text"
                placeholder="Ex: Collab SP — Filial Pinheiros"
                value={nomeFantasia}
                onChange={(e) => setNomeFantasia(e.target.value)}
                className={`w-full px-3.5 py-2.5 border rounded-xl font-medium focus:outline-none focus:border-[#FE5301] transition ${
                  isDark
                    ? 'bg-[#181B26] border-white/[0.08] text-white placeholder-slate-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'ativo' | 'inativo')}
                className={`w-full px-3 py-2.5 border rounded-xl font-semibold focus:outline-none focus:border-[#FE5301] transition ${
                  isDark
                    ? 'bg-[#181B26] border-white/[0.08] text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              >
                <option value="ativo">Ativa</option>
                <option value="inativo">Inativa</option>
              </select>
            </div>
          </div>

          {/* Endereço */}
          <div className="space-y-1.5">
            <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Endereço Completo *
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <textarea
                rows={3}
                required
                placeholder="Rua, número, complemento, bairro, cidade/UF e CEP"
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl font-medium focus:outline-none focus:border-[#FE5301] transition resize-none ${
                  isDark
                    ? 'bg-[#181B26] border-white/[0.08] text-white placeholder-slate-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className={`pt-4 border-t flex items-center justify-between ${
            isDark ? 'border-white/[0.08]' : 'border-slate-100'
          }`}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className={`px-4 py-2 text-xs font-bold transition ${
                isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FE5301] hover:bg-[#FF6A1A] active:scale-[0.98] disabled:opacity-70 text-white text-xs font-black rounded-xl shadow-lg shadow-[#FE5301]/25 transition"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isEditing ? 'Salvar Alterações' : 'Cadastrar Empresa'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
