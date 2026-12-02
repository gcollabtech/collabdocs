export type ContractType =
  | 'trabalho_clt'
  | 'trabalho_pj'
  | 'aluguel_residencial'
  | 'aluguel_comercial'
  | 'temporario'
  | 'prestacao_servicos'
  | 'fornecimento'
  | 'nda';

export type ContractStatus = 'vigente' | 'proximo_vencimento' | 'vencido' | 'rescindido' | 'em_revisao';

export type AnomalySeverity = 'alta' | 'media' | 'baixa';

export interface ContractAnomaly {
  id: string;
  tipo: 'ausencia_testemunhas' | 'sem_reajuste' | 'datas_inconsistentes' | 'renovacao_sem_aviso' | 'valor_atipico' | 'parte_incompleta' | 'clausula_critica';
  descricao: string;
  severidade: AnomalySeverity;
  sugestao: string;
}

export interface ContractParty {
  id: string;
  nome: string;
  tipoPapel: 'contratante' | 'contratada' | 'locador' | 'locatario' | 'fiador' | 'empregador' | 'empregado' | 'prestador';
  documento: string; // CPF ou CNPJ
  email?: string;
  representanteLegal?: string;
}

export interface ContractSigner {
  id: string;
  nome: string;
  documento: string;
  papel: string; // Ex: Diretor, Sócio, Procurador
  tipo: 'assinante_legal' | 'testemunha';
  assinado: boolean;
  dataAssinatura?: string;
}

export interface ContractValue {
  valorTotal?: number;
  valorMensal?: number;
  moeda: 'BRL' | 'USD' | 'EUR';
  formaPagamento?: string;
  indiceReajuste?: 'IPCA' | 'IGP-M' | 'INPC' | 'FIPE' | 'Sem reajuste' | 'Outro';
  diaVencimento?: number;
  multaRescisoriaPercentual?: number;
  garantiaTipo?: 'caucao' | 'fiador' | 'seguro_fianca' | 'sem_garantia';
}

export interface ContractDeadline {
  dataContrato: string; // YYYY-MM-DD
  dataInicio: string; // YYYY-MM-DD
  dataValidade?: string; // YYYY-MM-DD
  prazoDeterminado: boolean;
  duracaoMeses?: number;
  diasAvisoPrevio?: number;
  renovacaoAutomatica: boolean;
  prazoLimiteRenovacao?: string; // Data limite para manifestar cancelamento
}

export interface ContractTopic {
  chave: string;
  titulo: string;
  conteudo: string;
  categoria: 'partes' | 'financeiro' | 'prazos' | 'imovel' | 'juridico';
}

export interface Contract {
  id: string;
  titulo: string;
  numeroContrato?: string;
  tipo: ContractType;
  status: ContractStatus;
  resumo?: string;
  
  // Itens variáveis solicitados:
  dataContrato: string; // Data da celebração
  validade: string; // Data final ou 'Indeterminado'
  valores: ContractValue;
  prazos: ContractDeadline;
  partes: ContractParty[];
  assinantesETestemunhas: ContractSigner[];
  topicos?: ContractTopic[];
  
  // Segmentação por Empresa / Filial:
  companyId?: string;
  companyName?: string;
  companyCnpj?: string;
  companyMatchConfidence?: 'alta' | 'media' | 'baixa' | 'manual';
  companyMatchReason?: string;

  // Alertas e conformidade:
  anomalias: ContractAnomaly[];
  diasParaVencer?: number;
  
  // Metadados do arquivo:
  nomeArquivoOriginal?: string;
  tamanhoArquivo?: number;
  dataUpload: string;
  textoOriginal?: string;
}

export interface DashboardMetrics {
  totalContratos: number;
  contratosVigentes: number;
  proximosVencimento30Dias: number;
  contratosVencidos: number;
  contratosComAnomalias: number;
  valorTotalMensal: number;
  distribuicaoPorTipo: { tipo: ContractType; label: string; count: number }[];
}
