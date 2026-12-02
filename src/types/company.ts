export type CompanyUnitType = 'matriz' | 'filial';

export interface Company {
  id: string;
  cnpj: string;
  razaoSocial: string;
  nomeFantasia?: string;
  endereco: string;
  tipoUnidade: CompanyUnitType;
  status: 'ativo' | 'inativo';
  createdAt: string;
  updatedAt?: string;
}

export function normalizeCnpjDigits(cnpj: string): string {
  return (cnpj || '').replace(/\D/g, '');
}

export function formatCnpj(value: string): string {
  const digits = normalizeCnpjDigits(value).slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

export function getCompanyDisplayName(company: Pick<Company, 'razaoSocial' | 'nomeFantasia'>): string {
  if (company.nomeFantasia && company.nomeFantasia.trim().length > 0) {
    return `${company.nomeFantasia.trim()} — ${company.razaoSocial}`;
  }
  return company.razaoSocial;
}
