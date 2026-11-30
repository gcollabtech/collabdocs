import { Contract, DashboardMetrics } from '@/types/contract';
import { INITIAL_CONTRACTS } from './mockData';
import { calculateDaysRemaining } from './contractExtractor';

const STORAGE_KEY = 'collabdocs_contracts_v1';

export function getStoredContracts(): Contract[] {
  if (typeof window === 'undefined') {
    return INITIAL_CONTRACTS;
  }
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_CONTRACTS));
      return INITIAL_CONTRACTS;
    }
    const parsed: Contract[] = JSON.parse(data);
    
    // Recalcular dias para vencer dinamicamente com base na data atual
    return parsed.map(c => {
      const dias = calculateDaysRemaining(c.prazos?.dataValidade || (c.validade !== 'Indeterminado' ? c.validade : undefined));
      let status = c.status;
      if (dias !== undefined) {
        if (dias < 0) status = 'vencido';
        else if (dias <= 30) status = 'proximo_vencimento';
        else if (status !== 'rescindido' && status !== 'em_revisao') status = 'vigente';
      }
      return {
        ...c,
        diasParaVencer: dias,
        status
      };
    });
  } catch (err) {
    console.error('Erro ao ler contratos do localStorage:', err);
    return INITIAL_CONTRACTS;
  }
}

export function saveContracts(contracts: Contract[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(contracts));
  } catch (err) {
    console.error('Erro ao salvar contratos:', err);
  }
}

export function addContract(newContract: Contract): Contract[] {
  const current = getStoredContracts();
  const updated = [newContract, ...current];
  saveContracts(updated);
  return updated;
}

export function updateContract(updatedContract: Contract): Contract[] {
  const current = getStoredContracts();
  const updated = current.map(c => c.id === updatedContract.id ? updatedContract : c);
  saveContracts(updated);
  return updated;
}

export function deleteContract(contractId: string): Contract[] {
  const current = getStoredContracts();
  const updated = current.filter(c => c.id !== contractId);
  saveContracts(updated);
  return updated;
}

export function resetToDefaults(): Contract[] {
  saveContracts(INITIAL_CONTRACTS);
  return INITIAL_CONTRACTS;
}

export function computeDashboardMetrics(contracts: Contract[]): DashboardMetrics {
  const totalContratos = contracts.length;
  const contratosVigentes = contracts.filter(c => c.status === 'vigente').length;
  const proximosVencimento30Dias = contracts.filter(c => c.status === 'proximo_vencimento').length;
  const contratosVencidos = contracts.filter(c => c.status === 'vencido').length;
  const contratosComAnomalias = contracts.filter(c => c.anomalias && c.anomalias.length > 0).length;

  const valorTotalMensal = contracts.reduce((acc, c) => {
    return acc + (c.valores?.valorMensal || 0);
  }, 0);

  // Distribuicao por tipo
  const tipoCounts: Record<string, number> = {};
  contracts.forEach(c => {
    tipoCounts[c.tipo] = (tipoCounts[c.tipo] || 0) + 1;
  });

  const distribuicaoPorTipo = Object.entries(tipoCounts).map(([tipo, count]) => {
    return {
      tipo: tipo as any,
      label: tipo.replace(/_/g, ' ').toUpperCase(),
      count
    };
  });

  return {
    totalContratos,
    contratosVigentes,
    proximosVencimento30Dias,
    contratosVencidos,
    contratosComAnomalias,
    valorTotalMensal,
    distribuicaoPorTipo
  };
}
