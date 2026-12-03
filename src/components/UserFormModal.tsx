'use client';

import React, { useState, useEffect } from 'react';
import { User, UserRecord, UserRole } from '@/types/auth';
import { Company, getCompanyDisplayName } from '@/types/company';
import { ContractType } from '@/types/contract';
import { ALL_CONTRACT_TYPES, ROLE_PERMISSION_DESCRIPTIONS } from '@/lib/accessControl';
import { CONTRACT_TYPE_LABELS } from '@/lib/mockData';
import { useTheme } from '@/contexts/ThemeContext';
import { 
  X, 
  UserPlus, 
  UserCheck, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  CheckCircle2,
  Loader2,
  Building2,
  FileText,
  ShieldCheck
} from 'lucide-react';

export interface UserFormSubmitData {
  name: string;
  email: string;
  role: UserRole;
  password?: string;
  status: 'ativo' | 'inativo';
  accessAllCompanies: boolean;
  allowedCompanyIds: string[];
  accessAllContractTypes: boolean;
  allowedContractTypes: ContractType[];
}

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: UserFormSubmitData) => Promise<{ success: boolean; error?: string }>;
  userToEdit?: UserRecord | User | null;
  companies: Company[];
}

export const UserFormModal: React.FC<UserFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  userToEdit,
  companies
}) => {
  const { isDark } = useTheme();
  const isEditing = Boolean(userToEdit);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('Gestor de Contratos');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'ativo' | 'inativo'>('ativo');
  const [accessAllCompanies, setAccessAllCompanies] = useState(true);
  const [allowedCompanyIds, setAllowedCompanyIds] = useState<string[]>([]);
  const [accessAllContractTypes, setAccessAllContractTypes] = useState(true);
  const [allowedContractTypes, setAllowedContractTypes] = useState<ContractType[]>([]);
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userToEdit) {
      setName(userToEdit.name);
      setEmail(userToEdit.email);
      setRole(userToEdit.role);
      setStatus(userToEdit.status || 'ativo');
      setAccessAllCompanies(userToEdit.accessAllCompanies !== false);
      setAllowedCompanyIds(userToEdit.allowedCompanyIds || []);
      setAccessAllContractTypes(userToEdit.accessAllContractTypes !== false);
      setAllowedContractTypes(userToEdit.allowedContractTypes || []);
      setPassword('');
    } else {
      setName('');
      setEmail('');
      setRole('Gestor de Contratos');
      setPassword('');
      setStatus('ativo');
      setAccessAllCompanies(true);
      setAllowedCompanyIds([]);
      setAccessAllContractTypes(true);
      setAllowedContractTypes([]);
    }
    setError(null);
    setIsSaving(false);
  }, [userToEdit, isOpen]);

  if (!isOpen) return null;

  const isSuperAdminRole = role === 'Administrador' || email.trim().toLowerCase() === 'admin@collab.com.br';
  const roleInfo = ROLE_PERMISSION_DESCRIPTIONS[role];

  const toggleCompany = (companyId: string) => {
    setAllowedCompanyIds(prev =>
      prev.includes(companyId) ? prev.filter(id => id !== companyId) : [...prev, companyId]
    );
  };

  const toggleContractType = (type: ContractType) => {
    setAllowedContractTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('O nome completo é obrigatório.');
      return;
    }

    if (!email.trim()) {
      setError('O e-mail é obrigatório.');
      return;
    }

    if (!isEditing && (!password || password.trim().length < 4)) {
      setError('A senha deve conter no mínimo 4 caracteres.');
      return;
    }

    if (isEditing && password && password.trim().length > 0 && password.trim().length < 4) {
      setError('A nova senha deve conter no mínimo 4 caracteres.');
      return;
    }

    if (!isSuperAdminRole && !accessAllCompanies && allowedCompanyIds.length === 0) {
      setError('Selecione ao menos uma Empresa/Filial permitida ou marque "Todas as Empresas".');
      return;
    }

    if (!isSuperAdminRole && !accessAllContractTypes && allowedContractTypes.length === 0) {
      setError('Selecione ao menos um Tipo de Contrato permitido ou marque "Todos os Tipos".');
      return;
    }

    setIsSaving(true);
    try {
      const result = await onSave({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role,
        password: password && password.trim().length > 0 ? password.trim() : undefined,
        status,
        accessAllCompanies: isSuperAdminRole ? true : accessAllCompanies,
        allowedCompanyIds: isSuperAdminRole || accessAllCompanies ? [] : allowedCompanyIds,
        accessAllContractTypes: isSuperAdminRole ? true : accessAllContractTypes,
        allowedContractTypes: isSuperAdminRole || accessAllContractTypes ? [] : allowedContractTypes
      });

      if (result.success) {
        onClose();
      } else {
        setError(result.error || 'Ocorreu um erro ao salvar o usuário no banco de dados.');
      }
    } catch {
      setError('Falha de comunicação com o servidor ao salvar o usuário.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className={`w-full max-w-2xl h-[100dvh] sm:h-auto sm:max-h-[92vh] rounded-none sm:rounded-3xl shadow-2xl border-0 sm:border overflow-hidden flex flex-col transition-colors ${
        isDark ? 'bg-[#12141D] text-slate-100 border-white/[0.1]' : 'bg-white text-slate-800 border-slate-200'
      }`}>
        {/* Header */}
        <div className={`shrink-0 p-4 sm:p-6 pt-safe border-b flex items-center justify-between ${
          isDark ? 'border-white/[0.08] bg-[#0E1017]' : 'border-slate-100 bg-slate-50'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FE5301]/15 text-[#FE5301] border border-[#FE5301]/30 flex items-center justify-center">
              {isEditing ? <UserCheck className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <div>
              <h2 className={`text-base font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {isEditing ? 'Alterar Usuário & Perfil de Acesso' : 'Novo Usuário & Perfil de Acesso'}
              </h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Defina credenciais, perfil do usuário, empresas/filiais e tipos de contrato liberados.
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
        <form onSubmit={handleSubmit} className="p-6 min-h-0 flex-1 overflow-y-auto space-y-5 text-xs">
          {error && (
            <div className="p-3.5 rounded-xl bg-[#E5484D]/15 border border-[#E5484D]/30 text-[#FF6369] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#E5484D] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Dados Básicos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Nome Completo
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Carlos Eduardo Silveira"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full px-3.5 py-2.5 border rounded-xl font-medium focus:outline-none focus:border-[#FE5301] transition ${
                  isDark 
                    ? 'bg-[#181B26] border-white/[0.08] text-white placeholder-slate-500' 
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                E-mail Corporativo
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  placeholder="exemplo@collab.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl font-medium focus:outline-none focus:border-[#FE5301] transition ${
                    isDark 
                      ? 'bg-[#181B26] border-white/[0.08] text-white placeholder-slate-500' 
                      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Perfil & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Perfil do Usuário
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className={`w-full px-3 py-2.5 border rounded-xl font-semibold focus:outline-none focus:border-[#FE5301] transition ${
                  isDark 
                    ? 'bg-[#181B26] border-white/[0.08] text-white' 
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              >
                <option value="Administrador">Administrador (Total)</option>
                <option value="Diretor Jurídico">Diretor Jurídico</option>
                <option value="Gestor de Contratos">Gestor de Contratos</option>
                <option value="Analista de Compliance">Analista de Compliance</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Status da Conta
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
                <option value="ativo">Ativo (Acesso Liberado)</option>
                <option value="inativo">Inativo (Bloqueado)</option>
              </select>
            </div>
          </div>

          {/* Resumo de Permissões do Perfil */}
          <div className={`p-3.5 rounded-xl border flex items-start gap-2.5 ${
            isDark ? 'bg-[#181B26] border-white/[0.08]' : 'bg-orange-50/50 border-orange-200'
          }`}>
            <ShieldCheck className="w-4 h-4 text-[#FE5301] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {role} — {roleInfo.shortLabel}
              </div>
              <p className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {roleInfo.description}
              </p>
            </div>
          </div>

          {/* Escopo de Acesso por Empresa e Tipo de Contrato */}
          {isSuperAdminRole ? (
            <div className={`p-3.5 rounded-xl border text-[11px] font-semibold flex items-center gap-2 ${
              isDark
                ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}>
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>O perfil Administrador possui acesso irrestrito a todas as empresas/filiais e a todos os tipos de contrato.</span>
            </div>
          ) : (
            <div className="space-y-4">
              {/* 1. Acesso por Empresa / Filial */}
              <div className={`p-4 rounded-2xl border space-y-3 ${
                isDark ? 'bg-[#181B26] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold">
                    <Building2 className="w-4 h-4 text-[#FE5301]" />
                    <span className={isDark ? 'text-white' : 'text-slate-900'}>Acesso por Empresa / Filial</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAccessAllCompanies(true)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                        accessAllCompanies
                          ? 'bg-[#FE5301] text-white border-[#FE5301]'
                          : isDark
                            ? 'bg-[#12141D] text-slate-400 border-white/[0.08] hover:text-white'
                            : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                      }`}
                    >
                      Todas as Empresas
                    </button>
                    <button
                      type="button"
                      onClick={() => setAccessAllCompanies(false)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                        !accessAllCompanies
                          ? 'bg-[#FE5301] text-white border-[#FE5301]'
                          : isDark
                            ? 'bg-[#12141D] text-slate-400 border-white/[0.08] hover:text-white'
                            : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                      }`}
                    >
                      Selecionar Filiais
                    </button>
                  </div>
                </div>

                {!accessAllCompanies && (
                  <div className="space-y-2 pt-1">
                    {companies.length === 0 ? (
                      <p className={`text-[11px] italic ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Nenhuma empresa/filial cadastrada ainda. Cadastre em &quot;Empresas &amp; Filiais&quot; para restringir por unidade.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                        {companies.map(comp => {
                          const checked = allowedCompanyIds.includes(comp.id);
                          return (
                            <label
                              key={comp.id}
                              className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                                checked
                                  ? 'border-[#FE5301] bg-[#FE5301]/10'
                                  : isDark
                                    ? 'border-white/[0.08] bg-[#12141D] hover:border-white/20'
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCompany(comp.id)}
                                className="mt-0.5 accent-[#FE5301]"
                              />
                              <div className="min-w-0">
                                <div className={`font-bold text-[11px] truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                  {getCompanyDisplayName(comp)}
                                </div>
                                <div className={`text-[10px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                  {comp.cnpj}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 2. Acesso por Tipo de Contrato */}
              <div className={`p-4 rounded-2xl border space-y-3 ${
                isDark ? 'bg-[#181B26] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold">
                    <FileText className="w-4 h-4 text-[#FE5301]" />
                    <span className={isDark ? 'text-white' : 'text-slate-900'}>Acesso por Tipo de Contrato</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAccessAllContractTypes(true)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                        accessAllContractTypes
                          ? 'bg-[#FE5301] text-white border-[#FE5301]'
                          : isDark
                            ? 'bg-[#12141D] text-slate-400 border-white/[0.08] hover:text-white'
                            : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                      }`}
                    >
                      Todos os Tipos
                    </button>
                    <button
                      type="button"
                      onClick={() => setAccessAllContractTypes(false)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                        !accessAllContractTypes
                          ? 'bg-[#FE5301] text-white border-[#FE5301]'
                          : isDark
                            ? 'bg-[#12141D] text-slate-400 border-white/[0.08] hover:text-white'
                            : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                      }`}
                    >
                      Selecionar Tipos
                    </button>
                  </div>
                </div>

                {!accessAllContractTypes && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {ALL_CONTRACT_TYPES.map(type => {
                      const checked = allowedContractTypes.includes(type);
                      return (
                        <label
                          key={type}
                          className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition text-[11px] font-semibold ${
                            checked
                              ? 'border-[#FE5301] bg-[#FE5301]/10 text-[#FE5301]'
                              : isDark
                                ? 'border-white/[0.08] bg-[#12141D] text-slate-300 hover:border-white/20'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleContractType(type)}
                            className="accent-[#FE5301]"
                          />
                          <span className="truncate">{CONTRACT_TYPE_LABELS[type] || type}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Senha */}
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between items-center">
              <label className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {isEditing ? 'Nova Senha (Opcional)' : 'Senha Inicial'}
              </label>
              {isEditing && (
                <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Deixe em branco para manter a senha atual</span>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder={isEditing ? 'Manter senha atual' : 'Mínimo 4 caracteres'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full pl-10 pr-10 py-2.5 border rounded-xl font-medium focus:outline-none focus:border-[#FE5301] transition ${
                  isDark 
                    ? 'bg-[#181B26] border-white/[0.08] text-white placeholder-slate-500' 
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={`absolute right-3.5 top-3 transition ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-700'}`}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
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
                  <span>Gravando no Banco...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isEditing ? 'Salvar Alterações' : 'Cadastrar Usuário'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
