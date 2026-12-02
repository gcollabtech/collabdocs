import { ContractType } from './contract';

export type UserRole = 
  | 'Administrador'
  | 'Diretor Jurídico' 
  | 'Gestor de Contratos' 
  | 'Analista de Compliance';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
  status: 'ativo' | 'inativo';
  createdAt: string;
  accessAllCompanies: boolean;
  allowedCompanyIds: string[];
  accessAllContractTypes: boolean;
  allowedContractTypes: ContractType[];
}

export interface UserRecord extends User {
  passwordHash: string;
}

export interface AuthSession {
  user: User;
  token: string;
  createdAt: string;
  expiresAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export function isUserAdmin(user: User | null | undefined): boolean {
  if (!user) return false;
  return user.role === 'Administrador' || user.role === 'Diretor Jurídico' || user.email.toLowerCase() === 'admin@collab.com.br';
}

export function isSuperAdmin(user: User | null | undefined): boolean {
  if (!user) return false;
  return user.role === 'Administrador' || user.email.toLowerCase() === 'admin@collab.com.br';
}
