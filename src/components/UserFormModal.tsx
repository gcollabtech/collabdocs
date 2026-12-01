'use client';

import React, { useState, useEffect } from 'react';
import { User, UserRecord, UserRole } from '@/types/auth';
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
  Loader2
} from 'lucide-react';

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    name: string;
    email: string;
    role: UserRole;
    password?: string;
    status: 'ativo' | 'inativo';
  }) => Promise<{ success: boolean; error?: string }>;
  userToEdit?: UserRecord | User | null;
}

export const UserFormModal: React.FC<UserFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  userToEdit
}) => {
  const { isDark } = useTheme();
  const isEditing = Boolean(userToEdit);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('Gestor de Contratos');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'ativo' | 'inativo'>('ativo');
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userToEdit) {
      setName(userToEdit.name);
      setEmail(userToEdit.email);
      setRole(userToEdit.role);
      setStatus(userToEdit.status || 'ativo');
      setPassword('');
    } else {
      setName('');
      setEmail('');
      setRole('Gestor de Contratos');
      setPassword('');
      setStatus('ativo');
    }
    setError(null);
    setIsSaving(false);
  }, [userToEdit, isOpen]);

  if (!isOpen) return null;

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

    if (!isEditing && (!password || password.length < 4)) {
      setError('A senha deve conter no mínimo 4 caracteres.');
      return;
    }

    if (isEditing && password && password.trim().length > 0 && password.trim().length < 4) {
      setError('A nova senha deve conter no mínimo 4 caracteres.');
      return;
    }

    setIsSaving(true);
    try {
      const result = await onSave({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role,
        password: password && password.trim().length > 0 ? password.trim() : undefined,
        status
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className={`w-full max-w-lg rounded-3xl shadow-2xl border overflow-hidden flex flex-col max-h-[92vh] transition-colors ${
        isDark ? 'bg-[#12141D] text-slate-100 border-white/[0.1]' : 'bg-white text-slate-800 border-slate-200'
      }`}>
        {/* Header */}
        <div className={`shrink-0 p-6 border-b flex items-center justify-between ${
          isDark ? 'border-white/[0.08] bg-[#0E1017]' : 'border-slate-100 bg-slate-50'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FE5301]/15 text-[#FE5301] border border-[#FE5301]/30 flex items-center justify-center">
              {isEditing ? <UserCheck className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <div>
              <h2 className={`text-base font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {isEditing ? 'Alterar Dados do Usuário' : 'Novo Usuário do Portal'}
              </h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {isEditing ? 'As alterações são gravadas diretamente no banco de dados' : 'Preencha os dados de acesso e perfil do colaborador'}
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

          {/* Nome */}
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

          {/* E-mail */}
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

          {/* Cargo / Perfil */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Perfil de Acesso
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
