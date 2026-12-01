import { Contract } from '@/types/contract';

export const INITIAL_CONTRACTS: Contract[] = [
  {
    id: 'ct-001',
    titulo: 'Contrato de Trabalho CLT - Eng. Software Pleno',
    numeroContrato: 'RH-2024-089',
    tipo: 'trabalho_clt',
    status: 'vigente',
    resumo: 'Contratação por prazo indeterminado sob regime CLT com 30 dias de experiência renováveis.',
    dataContrato: '2024-03-01',
    validade: 'Indeterminado',
    dataUpload: '2024-03-02',
    valores: {
      valorMensal: 11500,
      moeda: 'BRL',
      formaPagamento: 'Depósito em conta salário até 5º dia útil',
      indiceReajuste: 'INPC',
      diaVencimento: 5
    },
    prazos: {
      dataContrato: '2024-03-01',
      dataInicio: '2024-03-01',
      prazoDeterminado: false,
      diasAvisoPrevio: 30,
      renovacaoAutomatica: false
    },
    partes: [
      {
        id: 'p-1',
        nome: 'Collab Soluções Tecnológicas S.A.',
        documento: '12.345.678/0001-90',
        tipoPapel: 'empregador',
        email: 'rh@collab.com.br'
      },
      {
        id: 'p-2',
        nome: 'Lucas Gabriel Silveira',
        documento: '432.189.908-11',
        tipoPapel: 'empregado',
        email: 'lucas.silveira@email.com'
      }
    ],
    assinantesETestemunhas: [
      {
        id: 's-1',
        nome: 'Mariana Duarte',
        documento: '287.654.321-00',
        papel: 'Diretora de Recursos Humanos',
        tipo: 'assinante_legal',
        assinado: true,
        dataAssinatura: '2024-03-01'
      },
      {
        id: 's-2',
        nome: 'Lucas Gabriel Silveira',
        documento: '432.189.908-11',
        papel: 'Empregado Contratado',
        tipo: 'assinante_legal',
        assinado: true,
        dataAssinatura: '2024-03-01'
      },
      {
        id: 's-3',
        nome: 'Fernanda Lima Souza',
        documento: '109.876.543-22',
        papel: 'Testemunha RH',
        tipo: 'testemunha',
        assinado: true
      },
      {
        id: 's-4',
        nome: 'Carlos Eduardo Nogueira',
        documento: '334.556.778-99',
        papel: 'Testemunha Jurídico',
        tipo: 'testemunha',
        assinado: true
      }
    ],
    anomalias: [],
    diasParaVencer: undefined
  },
  {
    id: 'ct-002',
    titulo: 'Locação Comercial - Sede Matriz Av. Paulista',
    numeroContrato: 'LOC-2023-441',
    tipo: 'aluguel_comercial',
    status: 'proximo_vencimento',
    resumo: 'Locação do 14º andar comercial com prazo de 36 meses. Vencimento próximo!',
    dataContrato: '2023-12-05',
    validade: '2026-12-05', // Vence em breve considerando o contexto
    dataUpload: '2023-12-06',
    valores: {
      valorMensal: 38000,
      valorTotal: 1368000,
      moeda: 'BRL',
      formaPagamento: 'Boleto bancário com bonificação por pontualidade',
      indiceReajuste: 'Sem reajuste', // ANOMALIA: contrato longo sem índice
      diaVencimento: 10,
      garantiaTipo: 'seguro_fianca',
      multaRescisoriaPercentual: 10
    },
    prazos: {
      dataContrato: '2023-12-05',
      dataInicio: '2023-12-05',
      dataValidade: '2026-12-05',
      prazoDeterminado: true,
      duracaoMeses: 36,
      diasAvisoPrevio: 60,
      renovacaoAutomatica: false
    },
    partes: [
      {
        id: 'p-3',
        nome: 'Paulista Empreendimentos Imobiliários Ltda',
        documento: '98.765.432/0001-10',
        tipoPapel: 'locador'
      },
      {
        id: 'p-4',
        nome: 'Collab Soluções Tecnológicas S.A.',
        documento: '12.345.678/0001-90',
        tipoPapel: 'locatario'
      }
    ],
    assinantesETestemunhas: [
      {
        id: 's-5',
        nome: 'Roberto Mansur',
        documento: '998.877.665-44',
        papel: 'Administrador Locador',
        tipo: 'assinante_legal',
        assinado: true,
        dataAssinatura: '2023-12-05'
      },
      {
        id: 's-6',
        nome: 'Mariana Duarte',
        documento: '287.654.321-00',
        papel: 'Procuradora Locatária',
        tipo: 'assinante_legal',
        assinado: true,
        dataAssinatura: '2023-12-05'
      },
      {
        id: 's-7',
        nome: 'Amanda R. Castro',
        documento: '554.433.221-10',
        papel: 'Testemunha Imobiliária',
        tipo: 'testemunha',
        assinado: true
      },
      {
        id: 's-8',
        nome: 'Bruno Carvalho',
        documento: '112.233.445-66',
        papel: 'Testemunha',
        tipo: 'testemunha',
        assinado: true
      }
    ],
    anomalias: [
      {
        id: 'an-002',
        tipo: 'sem_reajuste',
        severidade: 'media',
        descricao: 'Contrato comercial de 36 meses sem estipulação de índice de reajuste periódico.',
        sugestao: 'Adicionar aditivo com estipulação de reajuste anual por IPCA ou IGP-M.'
      }
    ],
    diasParaVencer: 18
  },
  {
    id: 'ct-003',
    titulo: 'Trabalho Temporário - Suporte Operacional Black Friday',
    numeroContrato: 'TEMP-2026-11',
    tipo: 'temporario',
    status: 'vigente',
    resumo: 'Contrato temporário para reforço sazonal de atendimento ao cliente.',
    dataContrato: '2026-09-01',
    validade: '2027-05-01', // 8 meses -> excede limite de 180 dias
    dataUpload: '2026-09-02',
    valores: {
      valorMensal: 4200,
      valorTotal: 33600,
      moeda: 'BRL',
      formaPagamento: 'Depósito bancário mensal',
      diaVencimento: 5
    },
    prazos: {
      dataContrato: '2026-09-01',
      dataInicio: '2026-09-01',
      dataValidade: '2027-05-01',
      prazoDeterminado: true,
      duracaoMeses: 8,
      diasAvisoPrevio: 15,
      renovacaoAutomatica: false
    },
    partes: [
      {
        id: 'p-5',
        nome: 'Staff Express Agência de Trabalho Temporário Ltda',
        documento: '44.555.666/0001-77',
        tipoPapel: 'contratante'
      },
      {
        id: 'p-6',
        nome: 'Juliana Beatriz Mendes',
        documento: '389.201.442-03',
        tipoPapel: 'empregado'
      }
    ],
    assinantesETestemunhas: [
      {
        id: 's-9',
        nome: 'Henrique Alves',
        documento: '776.655.443-21',
        papel: 'Gerente Operações',
        tipo: 'assinante_legal',
        assinado: true
      },
      {
        id: 's-10',
        nome: 'Juliana Beatriz Mendes',
        documento: '389.201.442-03',
        papel: 'Trabalhadora Temporária',
        tipo: 'assinante_legal',
        assinado: true
      }
    ],
    anomalias: [
      {
        id: 'an-003-1',
        tipo: 'clausula_critica',
        severidade: 'alta',
        descricao: 'Prazo do contrato temporário (8 meses) excede o limite legal de 180 dias estipulado pela Lei nº 6.019/74.',
        sugestao: 'Limitar vigência inicial a até 180 dias ou solicitar autorização do MTE para prorrogação.'
      },
      {
        id: 'an-003-2',
        tipo: 'ausencia_testemunhas',
        severidade: 'alta',
        descricao: 'Contrato não possui testemunhas qualificadas instrumentárias.',
        sugestao: 'Coletar assinatura de 2 testemunhas idôneas com CPF.'
      }
    ],
    diasParaVencer: 165
  },
  {
    id: 'ct-004',
    titulo: 'Prestação de Serviços PJ - Consultoria em Cibersegurança',
    numeroContrato: 'SRV-2025-102',
    tipo: 'prestacao_servicos',
    status: 'proximo_vencimento',
    resumo: 'Auditoria de segurança da informação e testes de intrusão semestrais.',
    dataContrato: '2025-11-20',
    validade: '2026-11-20',
    dataUpload: '2025-11-20',
    valores: {
      valorMensal: 14500,
      valorTotal: 174000,
      moeda: 'BRL',
      formaPagamento: 'Faturamento via NFS-e com prazo de 15 dias',
      indiceReajuste: 'IPCA',
      diaVencimento: 20
    },
    prazos: {
      dataContrato: '2025-11-20',
      dataInicio: '2025-11-20',
      dataValidade: '2026-11-20',
      prazoDeterminado: true,
      duracaoMeses: 12,
      diasAvisoPrevio: 10, // Menos de 15 dias em renovação automática!
      renovacaoAutomatica: true,
      prazoLimiteRenovacao: '2026-11-10'
    },
    partes: [
      {
        id: 'p-7',
        nome: 'Collab Soluções Tecnológicas S.A.',
        documento: '12.345.678/0001-90',
        tipoPapel: 'contratante'
      },
      {
        id: 'p-8',
        nome: 'ShieldGuard Seg Ciber Ltda',
        documento: '55.443.322/0001-88',
        tipoPapel: 'contratada'
      }
    ],
    assinantesETestemunhas: [
      {
        id: 's-11',
        nome: 'Carlos Santos',
        documento: '445.667.889-00',
        papel: 'CTO Collab',
        tipo: 'assinante_legal',
        assinado: true
      },
      {
        id: 's-12',
        nome: 'Alexandre Vianna',
        documento: '332.114.556-78',
        papel: 'Sócio Diretor ShieldGuard',
        tipo: 'assinante_legal',
        assinado: true
      },
      {
        id: 's-13',
        nome: 'Camila Rocha',
        documento: '998.776.554-32',
        papel: 'Testemunha Única',
        tipo: 'testemunha',
        assinado: true
      }
    ],
    anomalias: [
      {
        id: 'an-004-1',
        tipo: 'ausencia_testemunhas',
        severidade: 'alta',
        descricao: 'Apenas 1 testemunha qualificada no instrumento de prestação de serviços (ausência do requisito de 2 testemunhas do CPC).',
        sugestao: 'Colher assinatura de uma segunda testemunha com CPF válido.'
      },
      {
        id: 'an-004-2',
        tipo: 'renovacao_sem_aviso',
        severidade: 'media',
        descricao: 'Renovação automática estipulada com apenas 10 dias de aviso prévio para cancelamento.',
        sugestao: 'Ajustar para prazo razoável de pelo menos 30 dias de antecedência para aviso.'
      }
    ],
    diasParaVencer: 3
  },
  {
    id: 'ct-005',
    titulo: 'Locação Residencial - Moradia Diretor Executivo',
    numeroContrato: 'LOC-2025-012',
    tipo: 'aluguel_residencial',
    status: 'vencido',
    resumo: 'Apartamento duplex em Pinheiros alugado para acomodação corporativa.',
    dataContrato: '2024-10-15',
    validade: '2026-10-15',
    dataUpload: '2024-10-15',
    valores: {
      valorMensal: 8500,
      valorTotal: 204000,
      moeda: 'BRL',
      formaPagamento: 'Transferência Pix',
      indiceReajuste: 'IGP-M',
      diaVencimento: 1
    },
    prazos: {
      dataContrato: '2024-10-15',
      dataInicio: '2024-10-15',
      dataValidade: '2026-10-15',
      prazoDeterminado: true,
      duracaoMeses: 24,
      diasAvisoPrevio: 30,
      renovacaoAutomatica: false
    },
    partes: [
      {
        id: 'p-9',
        nome: 'Geraldo Magalhães Alvim',
        documento: '088.776.554-33',
        tipoPapel: 'locador'
      },
      {
        id: 'p-10',
        nome: 'Collab Soluções Tecnológicas S.A.',
        documento: '12.345.678/0001-90',
        tipoPapel: 'locatario'
      }
    ],
    assinantesETestemunhas: [
      {
        id: 's-14',
        nome: 'Geraldo Magalhães Alvim',
        documento: '088.776.554-33',
        papel: 'Locador Proprietário',
        tipo: 'assinante_legal',
        assinado: true
      },
      {
        id: 's-15',
        nome: 'Mariana Duarte',
        documento: '287.654.321-00',
        papel: 'Representante Collab',
        tipo: 'assinante_legal',
        assinado: true
      },
      {
        id: 's-16',
        nome: 'Paula Toledo',
        documento: '665.443.221-09',
        papel: 'Testemunha 1',
        tipo: 'testemunha',
        assinado: true
      },
      {
        id: 's-17',
        nome: 'Renato Farias',
        documento: '334.221.889-70',
        papel: 'Testemunha 2',
        tipo: 'testemunha',
        assinado: true
      }
    ],
    anomalias: [],
    diasParaVencer: -33
  }
];

export const CONTRACT_TYPE_LABELS: Record<string, string> = {
  trabalho_clt: 'Trabalho (CLT)',
  trabalho_pj: 'Trabalho / PJ',
  aluguel_residencial: 'Aluguel Residencial',
  aluguel_comercial: 'Aluguel Comercial',
  temporario: 'Temporário',
  prestacao_servicos: 'Prestação de Serviços',
  fornecimento: 'Fornecimento',
  nda: 'Acordo Confidencialidade (NDA)'
};

export const PARTY_ROLE_LABELS: Record<string, string> = {
  contratante: 'Contratante',
  contratada: 'Contratada',
  locador: 'Locador',
  locatario: 'Locatário',
  fiador: 'Fiador',
  empregador: 'Empregador',
  empregado: 'Empregado',
  prestador: 'Prestador'
};

export const CONTRACT_STATUS_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  vigente: { label: 'Vigente', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
  proximo_vencimento: { label: 'Próximo do Vencimento', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
  vencido: { label: 'Vencido', color: 'text-rose-700', bg: 'bg-rose-50 border-rose-200' },
  rescindido: { label: 'Rescindido', color: 'text-slate-600', bg: 'bg-slate-100 border-slate-200' },
  em_revisao: { label: 'Em Revisão', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' }
};
