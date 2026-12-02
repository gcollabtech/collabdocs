import { User, UserRole, isUserAdmin, isSuperAdmin } from '@/types/auth';
import { Contract, ContractType } from '@/types/contract';
import { Company } from '@/types/company';
import { CONTRACT_TYPE_LABELS } from '@/lib/mockData';

export const ALL_CONTRACT_TYPES: ContractType[] = [
  'trabalho_clt',
  'trabalho_pj',
  'aluguel_residencial',
  'aluguel_comercial',
  'temporario',
  'prestacao_servicos',
  'fornecimento',
  'nda'
];

export const ROLE_PERMISSION_DESCRIPTIONS: Record<UserRole, {
  shortLabel: string;
  description: string;
  canImport: boolean;
  canEditContract: boolean;
  canDeleteContract: boolean;
  canManageCompanies: boolean;
  canManageUsers: boolean;
}> = {
  'Administrador': {
    shortLabel: 'Acesso Total',
    description: 'Controle total do portal: gestão de empresas/filiais, usuários, perfis de acesso e todos os contratos.',
    canImport: true,
    canEditContract: true,
    canDeleteContract: true,
    canManageCompanies: true,
    canManageUsers: true
  },
  'Diretor Jurídico': {
    shortLabel: 'Gestão Jurídica & Admin',
    description: 'Administra empresas, usuários e contratos dentro do escopo liberado (padrão: acesso amplo).',
    canImport: true,
    canEditContract: true,
    canDeleteContract: true,
    canManageCompanies: true,
    canManageUsers: true
  },
  'Gestor de Contratos': {
    shortLabel: 'Operacional de Contratos',
    description: 'Visualiza, importa e gerencia contratos das empresas/filiais e tipos de contrato liberados no perfil.',
    canImport: true,
    canEditContract: true,
    canDeleteContract: false,
    canManageCompanies: false,
    canManageUsers: false
  },
  'Analista de Compliance': {
    shortLabel: 'Auditoria & Leitura',
    description: 'Audita conformidade, vencimentos e cláusulas dos contratos dentro das empresas e tipos permitidos.',
    canImport: false,
    canEditContract: false,
    canDeleteContract: false,
    canManageCompanies: false,
    canManageUsers: false
  }
};

export function hasAllCompaniesAccess(user: User | null | undefined): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  return user.accessAllCompanies !== false;
}

export function hasAllContractTypesAccess(user: User | null | undefined): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  return user.accessAllContractTypes !== false;
}

export function canAccessCompany(user: User | null | undefined, companyId?: string): boolean {
  if (!user) return false;
  if (hasAllCompaniesAccess(user)) return true;
  if (!companyId) return false;
  return Array.isArray(user.allowedCompanyIds) && user.allowedCompanyIds.includes(companyId);
}

export function canAccessContractType(user: User | null | undefined, contractType: ContractType): boolean {
  if (!user) return false;
  if (hasAllContractTypesAccess(user)) return true;
  return Array.isArray(user.allowedContractTypes) && user.allowedContractTypes.includes(contractType);
}

export function canAccessContract(user: User | null | undefined, contract: Contract): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;

  const typeAllowed = canAccessContractType(user, contract.tipo);
  if (!typeAllowed) return false;

  if (hasAllCompaniesAccess(user)) return true;
  if (!contract.companyId) return false;

  return Array.isArray(user.allowedCompanyIds) && user.allowedCompanyIds.includes(contract.companyId);
}

export function filterContractsForUser(user: User | null | undefined, contracts: Contract[]): Contract[] {
  if (!user) return [];
  if (isSuperAdmin(user)) return contracts;
  return contracts.filter(contract => canAccessContract(user, contract));
}

export function filterCompaniesForUser(user: User | null | undefined, companies: Company[]): Company[] {
  if (!user) return [];
  if (hasAllCompaniesAccess(user)) return companies;
  const allowed = new Set(user.allowedCompanyIds || []);
  return companies.filter(c => allowed.has(c.id));
}

export function getAllowedContractTypesForUser(user: User | null | undefined): ContractType[] {
  if (!user) return [];
  if (hasAllContractTypesAccess(user)) return ALL_CONTRACT_TYPES;
  return (user.allowedContractTypes || []).filter(t => ALL_CONTRACT_TYPES.includes(t));
}

export function canAccessNavCategory(
  user: User | null | undefined,
  category: 'trabalho' | 'aluguel' | 'temporario' | 'servicos'
): boolean {
  if (!user) return false;
  if (hasAllContractTypesAccess(user)) return true;
  const allowed = new Set(user.allowedContractTypes || []);
  switch (category) {
    case 'trabalho':
      return allowed.has('trabalho_clt') || allowed.has('trabalho_pj');
    case 'aluguel':
      return allowed.has('aluguel_residencial') || allowed.has('aluguel_comercial');
    case 'temporario':
      return allowed.has('temporario');
    case 'servicos':
      return allowed.has('prestacao_servicos') || allowed.has('fornecimento') || allowed.has('nda');
  }
}

export function canImportContracts(user: User | null | undefined): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  return ROLE_PERMISSION_DESCRIPTIONS[user.role]?.canImport ?? false;
}

export function canEditContracts(user: User | null | undefined): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  return ROLE_PERMISSION_DESCRIPTIONS[user.role]?.canEditContract ?? false;
}

export function canDeleteContracts(user: User | null | undefined): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  return ROLE_PERMISSION_DESCRIPTIONS[user.role]?.canDeleteContract ?? false;
}

export function canManageCompanies(user: User | null | undefined): boolean {
  return isUserAdmin(user);
}

export function getUserAccessSummary(user: User, companies: Company[]): {
  companiesLabel: string;
  typesLabel: string;
  isRestricted: boolean;
} {
  if (isSuperAdmin(user)) {
    return {
      companiesLabel: 'Todas as Empresas',
      typesLabel: 'Todos os Tipos',
      isRestricted: false
    };
  }

  let companiesLabel = 'Todas as Empresas';
  if (user.accessAllCompanies === false) {
    const ids = user.allowedCompanyIds || [];
    if (ids.length === 0) {
      companiesLabel = 'Nenhuma empresa liberada';
    } else if (ids.length === 1) {
      const comp = companies.find(c => c.id === ids[0]);
      companiesLabel = comp ? (comp.nomeFantasia || comp.razaoSocial) : '1 empresa';
    } else {
      companiesLabel = `${ids.length} empresas/filiais`;
    }
  }

  let typesLabel = 'Todos os Tipos';
  if (user.accessAllContractTypes === false) {
    const types = user.allowedContractTypes || [];
    if (types.length === 0) {
      typesLabel = 'Nenhum tipo liberado';
    } else if (types.length <= 2) {
      typesLabel = types.map(t => CONTRACT_TYPE_LABELS[t] || t).join(', ');
    } else {
      typesLabel = `${types.length} tipos de contrato`;
    }
  }

  return {
    companiesLabel,
    typesLabel,
    isRestricted: user.accessAllCompanies === false || user.accessAllContractTypes === false
  };
}
