'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { User, UserRole, isUserAdmin } from '@/types/auth';
import { Company } from '@/types/company';
import { getUserAccessSummary } from '@/lib/accessControl';
import { updateSessionUser } from '@/lib/authService';
import { useTheme } from '@/contexts/ThemeContext';
import { UserFormModal, UserFormSubmitData } from './UserFormModal';
import { 
  Users, 
  UserPlus, 
  Search, 
  ShieldCheck, 
  ShieldAlert, 
  Briefcase, 
  UserCheck, 
  CheckCircle2, 
  Edit3, 
  Trash2, 
  AlertTriangle,
  RefreshCw,
  Mail,
  Calendar,
  Lock,
  Loader2,
  Building2,
  FileText
} from 'lucide-react';

interface UsersManagementViewProps {
  currentUser: User | null;
  companies: Company[];
  onCurrentUserUpdated?: (user: User) => void;
}

export const UsersManagementView: React.FC<UsersManagementViewProps> = ({
  currentUser,
  companies,
  onCurrentUserUpdated
}) => {
  const { isDark } = useTheme();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<User | null>(null);

  // Notification states
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [dbConfigError, setDbConfigError] = useState<string | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setAlertMessage({ type, text });
    setTimeout(() => {
      setAlertMessage(null);
    }, 4500);
  }, []);

  // Carregar usuários diretamente do banco de dados (/api/users)
  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setDbConfigError(null);
    try {
      const res = await fetch('/api/users', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.users)) {
        setUsers(data.users);
      } else {
        const msg = data.error || 'Erro ao carregar usuários do banco de dados.';
        setDbConfigError(msg);
        showToast('error', msg);
      }
    } catch (err) {
      console.error('Erro ao buscar usuários no banco:', err);
      const msg = 'Falha de conexão ao buscar usuários no banco de dados.';
      setDbConfigError(msg);
      showToast('error', msg);
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Filtragem
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchesSearch = 
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.role.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesRole = selectedRole === 'all' || user.role === selectedRole;
      const matchesStatus = selectedStatus === 'all' || user.status === selectedStatus;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, selectedRole, selectedStatus]);

  // Contadores
  const stats = useMemo(() => {
    const total = users.length;
    const admins = users.filter(u => u.role === 'Administrador' || u.role === 'Diretor Jurídico').length;
    const gestores = users.filter(u => u.role === 'Gestor de Contratos').length;
    const compliance = users.filter(u => u.role === 'Analista de Compliance').length;
    const ativos = users.filter(u => u.status === 'ativo').length;
    return { total, admins, gestores, compliance, ativos };
  }, [users]);

  // Se o usuário logado não for admin
  if (!isUserAdmin(currentUser)) {
    return (
      <div className={`border border-[#E5484D]/30 rounded-2xl p-10 text-center max-w-xl mx-auto my-12 ${
        isDark ? 'bg-[#12141D]' : 'bg-white shadow-sm'
      }`}>
        <ShieldAlert className="w-14 h-14 text-[#E5484D] mx-auto mb-4" />
        <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
          Acesso Restrito ao Perfil Administrador
        </h2>
        <p className={`text-sm mb-6 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          Você não possui privilégios para gerenciar usuários e credenciais do portal. Entre em contato com a Diretoria Jurídica ou o Administrador do sistema.
        </p>
        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs border ${
          isDark ? 'bg-white/[0.04] text-slate-400 border-white/[0.08]' : 'bg-slate-50 text-slate-600 border-slate-200'
        }`}>
          <span>Seu perfil atual:</span>
          <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{currentUser?.role || 'Visitante'}</span>
        </div>
      </div>
    );
  }

  // Handlers de Ações (100% persistidos no Banco de Dados)
  const handleOpenCreate = () => {
    setUserToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user: User) => {
    setUserToEdit(user);
    setIsModalOpen(true);
  };

  const handleSaveUser = async (data: UserFormSubmitData): Promise<{ success: boolean; error?: string }> => {
    try {
      if (userToEdit) {
        // Atualizar usuário existente no banco
        const res = await fetch(`/api/users/${userToEdit.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const json = await res.json();

        if (res.ok && json.success) {
          if (json.user && currentUser && json.user.id === currentUser.id) {
            updateSessionUser(json.user);
            onCurrentUserUpdated?.(json.user);
          }
          await loadUsers();
          showToast('success', `Usuário "${data.name}" atualizado permanentemente no banco de dados!`);
          return { success: true };
        }
        return { success: false, error: json.error || 'Erro ao atualizar usuário no banco.' };
      } else {
        // Cadastrar novo usuário no banco
        if (!data.password) {
          return { success: false, error: 'A senha é obrigatória para novos usuários.' };
        }

        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const json = await res.json();

        if (res.ok && json.success) {
          await loadUsers();
          showToast('success', `Usuário "${data.name}" cadastrado permanentemente no banco de dados!`);
          return { success: true };
        }
        return { success: false, error: json.error || 'Erro ao cadastrar usuário no banco.' };
      }
    } catch (err) {
      console.error('Erro ao salvar usuário:', err);
      return { success: false, error: 'Falha de comunicação com o banco de dados.' };
    }
  };

  const handleDelete = async (user: User) => {
    if (user.id === currentUser?.id) {
      alert('Você não pode excluir sua própria conta enquanto estiver logado.');
      return;
    }
    if (user.email.toLowerCase() === 'admin@collab.com.br') {
      alert('O administrador principal do sistema não pode ser removido.');
      return;
    }

    const confirmDelete = window.confirm(
      `Deseja realmente remover o usuário "${user.name}" (${user.email})?\nEsta ação revogará imediatamente o acesso deste usuário no banco de dados.`
    );

    if (!confirmDelete) return;

    try {
      const res = await fetch(`/api/users/${user.id}?currentUserId=${encodeURIComponent(currentUser?.id || '')}`, {
        method: 'DELETE'
      });
      const json = await res.json();

      if (res.ok && json.success) {
        await loadUsers();
        showToast('success', `Usuário "${user.name}" removido do banco de dados.`);
      } else {
        showToast('error', json.error || 'Erro ao remover usuário.');
      }
    } catch {
      showToast('error', 'Falha de comunicação ao remover usuário do banco.');
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'Administrador':
      case 'Diretor Jurídico':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-black bg-[#FE5301]/15 text-[#FE5301] border border-[#FE5301]/30">
            <ShieldCheck className="w-3.5 h-3.5 text-[#FE5301]" />
            {role}
          </span>
        );
      case 'Gestor de Contratos':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-500/15 text-blue-500 border border-blue-500/30">
            <Briefcase className="w-3.5 h-3.5 text-blue-500" />
            {role}
          </span>
        );
      case 'Analista de Compliance':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-500/15 text-purple-500 border border-purple-500/30">
            <UserCheck className="w-3.5 h-3.5 text-purple-500" />
            {role}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Persistent DB Configuration / Connection Alert */}
      {dbConfigError && (
        <div
          className={`flex items-start gap-3 p-4 rounded-xl border ${
            isDark
              ? 'bg-rose-950/70 border-rose-500/50 text-rose-200'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <p className="font-bold">Conexão com o banco de dados indisponível</p>
            <p className="opacity-90 leading-relaxed">{dbConfigError}</p>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {alertMessage && (
        <div 
          className={`flex items-center justify-between p-4 rounded-xl border animate-in fade-in slide-in-from-top-2 duration-300 ${
            alertMessage.type === 'success' 
              ? (isDark ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-emerald-800')
              : (isDark ? 'bg-rose-950/60 border-rose-500/40 text-rose-300' : 'bg-rose-50 border-rose-300 text-rose-800')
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
          <button 
            onClick={() => setAlertMessage(null)}
            className="text-xs font-bold underline opacity-75 hover:opacity-100"
          >
            Fechar
          </button>
        </div>
      )}

      {/* 1. Header & Primary Action */}
      <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl border shadow-xl transition-colors ${
        isDark ? 'bg-[#12141D] border-white/[0.08]' : 'bg-white border-slate-200'
      }`}>
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[#FE5301]/10 rounded-xl border border-[#FE5301]/30">
              <Users className="w-5 h-5 text-[#FE5301]" />
            </div>
            <h2 className={`text-lg font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Gestão de Usuários &amp; Acessos
            </h2>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Usuários e senhas gravados de forma permanente no banco de dados (preservados em todas as atualizações do portal).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadUsers}
            disabled={isLoading}
            title="Recarregar lista do banco de dados"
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
            <UserPlus className="w-4 h-4 text-white" strokeWidth={2.5} />
            <span>Novo Usuário</span>
          </button>
        </div>
      </div>

      {/* 2. KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`p-4 rounded-xl border transition-colors ${
          isDark ? 'bg-[#12141D] border-white/[0.06]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Total Cadastrado
          </div>
          <div className="flex items-baseline justify-between">
            <span className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.total}</span>
            <span className="text-xs font-semibold text-emerald-500">{stats.ativos} ativos</span>
          </div>
        </div>

        <div className={`p-4 rounded-xl border transition-colors ${
          isDark ? 'bg-[#12141D] border-white/[0.06]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="text-[11px] font-bold text-[#FE5301] uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin &amp; Diretoria</span>
          </div>
          <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.admins}</div>
        </div>

        <div className={`p-4 rounded-xl border transition-colors ${
          isDark ? 'bg-[#12141D] border-white/[0.06]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="text-[11px] font-bold text-blue-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5" />
            <span>Gestores de Contratos</span>
          </div>
          <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.gestores}</div>
        </div>

        <div className={`p-4 rounded-xl border transition-colors ${
          isDark ? 'bg-[#12141D] border-white/[0.06]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="text-[11px] font-bold text-purple-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Analistas de Compliance</span>
          </div>
          <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.compliance}</div>
        </div>
      </div>

      {/* 3. Filtros & Busca */}
      <div className={`p-4 rounded-xl border flex flex-col md:flex-row gap-3 items-center justify-between transition-colors ${
        isDark ? 'bg-[#12141D] border-white/[0.08]' : 'bg-white border-slate-200 shadow-xs'
      }`}>
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por nome, e-mail ou cargo..."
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
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className={`border text-xs rounded-xl px-3 py-2 outline-none focus:border-[#FE5301] transition ${
              isDark 
                ? 'bg-[#08090C] border-white/[0.08] text-slate-200' 
                : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}
          >
            <option value="all">Todos os Cargos</option>
            <option value="Administrador">Administrador</option>
            <option value="Diretor Jurídico">Diretor Jurídico</option>
            <option value="Gestor de Contratos">Gestor de Contratos</option>
            <option value="Analista de Compliance">Analista de Compliance</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className={`border text-xs rounded-xl px-3 py-2 outline-none focus:border-[#FE5301] transition ${
              isDark 
                ? 'bg-[#08090C] border-white/[0.08] text-slate-200' 
                : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}
          >
            <option value="all">Todos os Status</option>
            <option value="ativo">Ativos</option>
            <option value="inativo">Inativos</option>
          </select>

          <span className={`text-[11px] font-semibold hidden sm:inline ml-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {filteredUsers.length} de {users.length}
          </span>
        </div>
      </div>

      {/* 4. Lista de Usuários (Cards no Mobile / Tabela no Desktop) */}
      <div className={`border rounded-2xl overflow-hidden shadow-xl transition-colors ${
        isDark ? 'bg-[#12141D] border-white/[0.08]' : 'bg-white border-slate-200'
      }`}>
        {/* Mobile Cards (< md) */}
        <div className={`md:hidden divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-100'}`}>
          {isLoading ? (
            <div className="py-12 text-center text-slate-400">
              <Loader2 className="w-7 h-7 text-[#FE5301] mx-auto mb-2 animate-spin" />
              <p className="text-xs font-semibold">Carregando usuários do banco de dados...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-12 px-4 text-center text-slate-400">
              <Users className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-50" />
              <p className={`text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Nenhum usuário encontrado</p>
              <p className="text-xs text-slate-400 mt-1">Verifique os filtros ou cadastre um novo usuário.</p>
            </div>
          ) : (
            filteredUsers.map((user) => {
              const isCurrent = user.id === currentUser?.id;
              const isMainAdmin = user.email.toLowerCase() === 'admin@collab.com.br';
              const accessSummary = getUserAccessSummary(user, companies);

              return (
                <div key={user.id} className="p-4 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FE5301] to-[#FF7A33] border border-[#FE5301]/40 flex items-center justify-center text-white font-black text-xs shrink-0">
                        {user.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <div className={`font-bold text-sm flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          <span className="truncate">{user.name}</span>
                          {isCurrent && (
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[#FE5301]/20 text-[#FE5301] border border-[#FE5301]/40 shrink-0">
                              Você
                            </span>
                          )}
                        </div>
                        <div className={`text-[11px] flex items-center gap-1.5 mt-0.5 truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          <Mail className="w-3 h-3 shrink-0" />
                          <span className="truncate">{user.email}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {getRoleBadge(user.role)}
                    {user.status === 'ativo' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Ativo
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-500/15 text-slate-500 border border-slate-500/30">
                        Inativo
                      </span>
                    )}
                  </div>

                  <div className={`p-3 rounded-xl border space-y-1.5 ${
                    isDark ? 'bg-[#0E1017] border-white/[0.06]' : 'bg-slate-50 border-slate-200/80'
                  }`}>
                    <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                      <Building2 className="w-3.5 h-3.5 text-[#FE5301] shrink-0" />
                      <span>{accessSummary.companiesLabel}</span>
                    </div>
                    <div className={`flex items-center gap-1.5 text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{accessSummary.typesLabel}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className={`text-[11px] flex items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      <Calendar className="w-3.5 h-3.5" />
                      {user.createdAt}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenEdit(user)}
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
                        onClick={() => handleDelete(user)}
                        disabled={isCurrent || isMainAdmin}
                        className={`p-2 rounded-xl border transition ${
                          isCurrent || isMainAdmin
                            ? 'opacity-30 cursor-not-allowed border-transparent text-slate-400'
                            : isDark
                              ? 'bg-white/[0.04] text-rose-400 border-white/[0.08]'
                              : 'bg-rose-50 text-rose-600 border-rose-200'
                        }`}
                        title="Excluir usuário"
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

        {/* Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className={`border-b text-[10px] font-black tracking-wider uppercase ${
                isDark 
                  ? 'border-white/[0.08] bg-[#0A0C13] text-slate-400' 
                  : 'border-slate-200 bg-slate-50 text-slate-500'
              }`}>
                <th className="py-3.5 px-5">Usuário / Identificação</th>
                <th className="py-3.5 px-5">Perfil</th>
                <th className="py-3.5 px-5">Empresas &amp; Tipos Liberados</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5">Data Cadastro</th>
                <th className="py-3.5 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-white/[0.04]' : 'divide-slate-100'}`}>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-7 h-7 text-[#FE5301] mx-auto mb-2 animate-spin" />
                    <p className="text-xs font-semibold">Carregando usuários do banco de dados...</p>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Users className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-50" />
                    <p className={`text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Nenhum usuário encontrado</p>
                    <p className="text-xs text-slate-400 mt-1">Verifique os filtros ou cadastre um novo usuário.</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isCurrent = user.id === currentUser?.id;
                  const isMainAdmin = user.email.toLowerCase() === 'admin@collab.com.br';
                  const accessSummary = getUserAccessSummary(user, companies);

                  return (
                    <tr 
                      key={user.id}
                      className={`transition group ${isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50'}`}
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#FE5301] to-[#FF7A33] border border-[#FE5301]/40 flex items-center justify-center text-white font-black text-xs shrink-0 shadow-md shadow-[#FE5301]/20">
                            {user.avatarInitials}
                          </div>
                          <div>
                            <div className={`font-bold text-xs flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                              <span>{user.name}</span>
                              {isCurrent && (
                                <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[#FE5301]/20 text-[#FE5301] border border-[#FE5301]/40">
                                  Você
                                </span>
                              )}
                            </div>
                            <div className={`text-[11px] flex items-center gap-1.5 mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                              <Mail className="w-3 h-3 text-slate-400" />
                              <span>{user.email}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-5">
                        {getRoleBadge(user.role)}
                      </td>

                      <td className="py-4 px-5">
                        <div className="space-y-1">
                          <div className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            isDark ? 'bg-white/[0.05] text-slate-200' : 'bg-slate-100 text-slate-700'
                          }`}>
                            <Building2 className="w-3 h-3 text-[#FE5301]" />
                            <span>{accessSummary.companiesLabel}</span>
                          </div>
                          <div className={`flex items-center gap-1.5 text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            <FileText className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate max-w-[200px]" title={accessSummary.typesLabel}>
                              {accessSummary.typesLabel}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-5">
                        {user.status === 'ativo' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Ativo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-500/15 text-slate-500 border border-slate-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                            Inativo
                          </span>
                        )}
                      </td>

                      <td className={`py-4 px-5 font-medium text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{user.createdAt}</span>
                        </div>
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(user)}
                            title="Editar usuário"
                            className={`p-2 rounded-lg border transition ${
                              isDark 
                                ? 'bg-white/[0.04] hover:bg-[#FE5301]/20 hover:text-[#FE5301] text-slate-300 border-white/[0.08] hover:border-[#FE5301]/40' 
                                : 'bg-slate-50 hover:bg-[#FE5301]/15 hover:text-[#FE5301] text-slate-600 border-slate-200 hover:border-[#FE5301]/40'
                            }`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDelete(user)}
                            disabled={isCurrent || isMainAdmin}
                            title={
                              isCurrent 
                                ? 'Não é possível excluir a sua própria conta ativa' 
                                : isMainAdmin 
                                  ? 'O admin principal não pode ser removido' 
                                  : 'Excluir usuário'
                            }
                            className={`p-2 rounded-lg border transition ${
                              isCurrent || isMainAdmin
                                ? 'bg-transparent border-transparent text-slate-400 cursor-not-allowed opacity-30'
                                : isDark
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

        {/* Footer com Aviso de Segurança */}
        <div className={`p-4 border-t flex flex-col sm:flex-row items-center justify-between text-xs gap-2 ${
          isDark 
            ? 'border-white/[0.06] bg-[#0A0C13] text-slate-400' 
            : 'border-slate-100 bg-slate-50 text-slate-600'
        }`}>
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-[#FE5301]" />
            <span>Persistência direta no banco de dados com auditoria de credenciais.</span>
          </div>
          <div className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            Regra Grupo Collab: Apenas Diretores e Administradores possuem permissão de escrita.
          </div>
        </div>
      </div>

      {/* Modal de Criação / Edição */}
      <UserFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveUser}
        userToEdit={userToEdit}
        companies={companies}
      />
    </div>
  );
};
