import { Contract, ContractAnomaly, ContractDeadline, ContractParty, ContractSigner, ContractType, ContractValue } from '@/types/contract';

export function calculateDaysRemaining(targetDateStr?: string): number | undefined {
  if (!targetDateStr || targetDateStr.toLowerCase() === 'indeterminado') {
    return undefined;
  }
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(targetDateStr);
  if (isNaN(target.getTime())) return undefined;
  
  const diffTime = target.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function detectContractAnomalies(
  tipo: ContractType,
  prazos: ContractDeadline,
  valores: ContractValue,
  partes: ContractParty[],
  assinantes: ContractSigner[]
): ContractAnomaly[] {
  const anomalias: ContractAnomaly[] = [];

  // 1. Ausência de testemunhas (especialmente contratos civis, aluguéis, prestações de serviços)
  const testemunhas = assinantes.filter(a => a.tipo === 'testemunha');
  if (['aluguel_residencial', 'aluguel_comercial', 'prestacao_servicos', 'fornecimento'].includes(tipo)) {
    if (testemunhas.length < 2) {
      anomalias.push({
        id: `anom-${Date.now()}-1`,
        tipo: 'ausencia_testemunhas',
        severidade: 'alta',
        descricao: `Contrato possui apenas ${testemunhas.length} testemunha(s). Contratos particulares necessitam de 2 testemunhas para constituir título executivo extrajudicial (Art. 784, III do CPC).`,
        sugestao: 'Adicionar qualificação e assinatura de duas testemunhas instrumentárias.'
      });
    }
  }

  // 2. Inconsistência de Datas
  if (prazos.dataValidade && prazos.dataValidade.toLowerCase() !== 'indeterminado') {
    const dInicio = new Date(prazos.dataInicio || prazos.dataContrato);
    const dFim = new Date(prazos.dataValidade);
    if (!isNaN(dInicio.getTime()) && !isNaN(dFim.getTime()) && dFim < dInicio) {
      anomalias.push({
        id: `anom-${Date.now()}-2`,
        tipo: 'datas_inconsistentes',
        severidade: 'alta',
        descricao: 'Data de término/validade é anterior à data de início do contrato.',
        sugestao: 'Corrigir a data de encerramento do contrato.'
      });
    }
  }

  // 3. Ausência de Índice de Reajuste em contratos de longa duração (> 12 meses)
  const duracao = prazos.duracaoMeses || 0;
  if ((duracao >= 12 || !prazos.prazoDeterminado) && (!valores.indiceReajuste || valores.indiceReajuste === 'Sem reajuste')) {
    anomalias.push({
      id: `anom-${Date.now()}-3`,
      tipo: 'sem_reajuste',
      severidade: 'media',
      descricao: 'Contrato com vigência igual ou superior a 12 meses sem estipulação de índice de reajuste inflacionário (ex: IPCA ou IGP-M).',
      sugestao: 'Definir cláusula de reajuste anual com índice oficial para evitar defasagem financeira.'
    });
  }

  // 4. Renovação Automática sem Aviso Prévio Delimitado
  if (prazos.renovacaoAutomatica && (!prazos.diasAvisoPrevio || prazos.diasAvisoPrevio < 15)) {
    anomalias.push({
      id: `anom-${Date.now()}-4`,
      tipo: 'renovacao_sem_aviso',
      severidade: 'media',
      descricao: 'Contrato prevê renovação automática com aviso prévio inexistente ou inferior a 15 dias, gerando risco de prorrogação involuntária.',
      sugestao: 'Estipular prazo mínimo de aviso prévio de 30 a 60 dias para oposição à renovação automática.'
    });
  }

  // 5. Partes com dados incompletos (sem CPF ou CNPJ válido)
  const partesSemDoc = partes.filter(p => !p.documento || p.documento.trim().length < 9);
  if (partesSemDoc.length > 0) {
    anomalias.push({
      id: `anom-${Date.now()}-5`,
      tipo: 'parte_incompleta',
      severidade: 'alta',
      descricao: `Identificado(s) ${partesSemDoc.length} parte(s) contratante(s) sem documento de identificação (CPF/CNPJ) cadastrado.`,
      sugestao: 'Complementar o número de documento e endereço das partes para garantir validade jurídica.'
    });
  }

  // 6. Contrato de trabalho temporário com duração superior ao teto legal (180 dias / 6 meses)
  if (tipo === 'temporario' && prazos.duracaoMeses && prazos.duracaoMeses > 6) {
    anomalias.push({
      id: `anom-${Date.now()}-6`,
      tipo: 'clausula_critica',
      severidade: 'alta',
      descricao: `Contrato temporário estipulado por ${prazos.duracaoMeses} meses. Pela Lei 6.019/74, o trabalho temporário não pode exceder 180 dias sem prévia prorrogação autorizada pelo Ministério do Trabalho.`,
      sugestao: 'Ajustar o prazo máximo ou prever transição para contrato por prazo indeterminado.'
    });
  }

  // 7. Valor Zerado ou Não Especificado
  if (!valores.valorTotal && !valores.valorMensal) {
    anomalias.push({
      id: `anom-${Date.now()}-7`,
      tipo: 'valor_atipico',
      severidade: 'alta',
      descricao: 'Nenhum valor financeiro ou contraprestação foi identificado no contrato.',
      sugestao: 'Verificar se o contrato é oneroso e registrar o valor acordado ou forma de remuneração.'
    });
  }

  return anomalias;
}

/**
 * Extrator que analisa o texto do contrato (regex + parsing heurístico e NLP estruturado)
 */
export function extractContractFromText(rawText: string, fileName?: string): Partial<Contract> {
  const clean = rawText.replace(/\r\n/g, '\n');
  const lower = clean.toLowerCase();

  // 1. Detectar Tipo
  let tipo: ContractType = 'prestacao_servicos';
  if (lower.includes('locação') || lower.includes('aluguel') || lower.includes('locador') || lower.includes('locatário')) {
    tipo = lower.includes('comercial') || lower.includes('ponto comercial') ? 'aluguel_comercial' : 'aluguel_residencial';
  } else if (lower.includes('trabalho temporário') || lower.includes('lei 6.019') || lower.includes('temporário')) {
    tipo = 'temporario';
  } else if (lower.includes('clt') || lower.includes('carteira de trabalho') || lower.includes('empregado') || lower.includes('empregador')) {
    tipo = 'trabalho_clt';
  } else if (lower.includes('prestação de serviços') && (lower.includes('pessoa jurídica') || lower.includes('pj'))) {
    tipo = 'trabalho_pj';
  } else if (lower.includes('confidencialidade') || lower.includes('nda') || lower.includes('sigilo')) {
    tipo = 'nda';
  } else if (lower.includes('fornecimento')) {
    tipo = 'fornecimento';
  }

  // 2. Extrair Datas
  // Procura padrão de datas DD/MM/AAAA ou "DD de Mês de AAAA"
  const dateRegex = /\b(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{4})\b/g;
  const datesFound: string[] = [];
  let match;
  while ((match = dateRegex.exec(clean)) !== null) {
    const day = match[1].padStart(2, '0');
    const month = match[2].padStart(2, '0');
    const year = match[3];
    datesFound.push(`${year}-${month}-${day}`);
  }

  // Procurar por extenso: ex: "15 de janeiro de 2024"
  const monthNames: Record<string, string> = {
    janeiro: '01', fevereiro: '02', março: '03', marco: '03', abril: '04', maio: '05', junho: '06',
    julho: '07', agosto: '08', setembro: '09', outubro: '10', novembro: '11', dezembro: '12'
  };
  const dateExtRegex = /(\d{1,2})\s+de\s+(janeiro|fevereiro|março|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+de\s+(\d{4})/gi;
  while ((match = dateExtRegex.exec(clean)) !== null) {
    const day = match[1].padStart(2, '0');
    const month = monthNames[match[2].toLowerCase()];
    const year = match[3];
    datesFound.push(`${year}-${month}-${day}`);
  }

  const dataContrato: string = datesFound[0] || new Date().toISOString().split('T')[0];
  
  // Prazo e validade
  let validade = 'Indeterminado';
  let duracaoMeses = 12;
  const mesesMatch = lower.match(/(\d+)\s*(meses|mês|mes)/i);
  if (mesesMatch) {
    duracaoMeses = parseInt(mesesMatch[1], 10);
  }

  if (datesFound.length > 1) {
    validade = datesFound[datesFound.length - 1];
  } else if (duracaoMeses && dataContrato) {
    const d = new Date(dataContrato);
    d.setMonth(d.getMonth() + duracaoMeses);
    validade = d.toISOString().split('T')[0];
  }

  // 3. Extrair Valores
  const valorRegex = /R\$\s?([\d\.,]+)/g;
  const valoresEncontrados: number[] = [];
  let vMatch;
  while ((vMatch = valorRegex.exec(clean)) !== null) {
    const numStr = vMatch[1].replace(/\./g, '').replace(',', '.');
    const val = parseFloat(numStr);
    if (!isNaN(val) && val > 0) {
      valoresEncontrados.push(val);
    }
  }

  let valorMensal = valoresEncontrados.length > 0 ? valoresEncontrados[0] : undefined;
  let valorTotal: number | undefined = undefined;
  if (valoresEncontrados.length > 1) {
    valorTotal = Math.max(...valoresEncontrados);
  } else if (valorMensal && duracaoMeses) {
    valorTotal = valorMensal * duracaoMeses;
  }

  // Detectar Reajuste
  let indiceReajuste: ContractValue['indiceReajuste'] = 'Sem reajuste';
  if (lower.includes('ipca')) indiceReajuste = 'IPCA';
  else if (lower.includes('igp-m') || lower.includes('igpm')) indiceReajuste = 'IGP-M';
  else if (lower.includes('inpc')) indiceReajuste = 'INPC';
  else if (lower.includes('fipe')) indiceReajuste = 'FIPE';

  // 4. Extrair Prazos
  const renovacaoAutomatica = lower.includes('renovação automática') || lower.includes('renovará automaticamente') || lower.includes('renova-se automaticamente');
  let diasAvisoPrevio = 30;
  const avisoMatch = lower.match(/aviso prévio de\s+(\d+)\s+dias/i) || lower.match(/antecedência de\s+(\d+)\s+dias/i);
  if (avisoMatch) {
    diasAvisoPrevio = parseInt(avisoMatch[1], 10);
  }

  // 5. Extrair Partes e Documentos (CNPJs e CPFs)
  const partes: ContractParty[] = [];
  const cnpjRegex = /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g;
  const cpfRegex = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g;

  const cnpjs = clean.match(cnpjRegex) || [];
  const cpfs = clean.match(cpfRegex) || [];

  if (cnpjs.length > 0 && cnpjs[0]) {
    partes.push({
      id: 'party-1',
      nome: 'Contratante / Empresa Líder',
      documento: cnpjs[0],
      tipoPapel: 'contratante'
    });
  }
  if (cnpjs.length > 1 && cnpjs[1]) {
    partes.push({
      id: 'party-2',
      nome: 'Contratada / Fornecedora',
      documento: cnpjs[1],
      tipoPapel: 'contratada'
    });
  } else if (cpfs.length > 0 && cpfs[0]) {
    partes.push({
      id: 'party-2',
      nome: tipo.includes('aluguel') ? 'Locatário / Inquilino' : (tipo.includes('trabalho') ? 'Empregado / Prestador' : 'Contratada'),
      documento: cpfs[0],
      tipoPapel: tipo.includes('aluguel') ? 'locatario' : (tipo.includes('trabalho') ? 'empregado' : 'prestador')
    });
  }

  if (partes.length === 0) {
    partes.push({
      id: 'party-def-1',
      nome: 'Parte Contratante Principal',
      documento: '',
      tipoPapel: 'contratante'
    });
  }

  // 6. Assinantes e Testemunhas
  const assinantes: ContractSigner[] = [];
  // Identifica linhas após "TESTEMUNHAS:" ou nomes próximos a CPF
  const temSecaoTestemunha = lower.includes('testemunha') || lower.includes('testemunhas:');
  
  // Assinantes legais
  assinantes.push({
    id: 'sig-1',
    nome: 'Representante Legal Contratante',
    documento: (cpfs.length > 1 && cpfs[1]) ? cpfs[1] : (cpfs[0] || 'Não informado'),
    papel: 'Administrador / Procurador',
    tipo: 'assinante_legal',
    assinado: true,
    dataAssinatura: dataContrato
  });

  assinantes.push({
    id: 'sig-2',
    nome: 'Representante Legal Contratada',
    documento: (cpfs.length > 2 && cpfs[2]) ? cpfs[2] : 'Não informado',
    papel: 'Sócio / Representante',
    tipo: 'assinante_legal',
    assinado: true,
    dataAssinatura: dataContrato
  });

  if (temSecaoTestemunha) {
    // Procura testemunhas
    assinantes.push({
      id: 'wit-1',
      nome: 'Testemunha 1',
      documento: (cpfs.length > 3 && cpfs[3]) ? cpfs[3] : 'CPF Pendente',
      papel: 'Testemunha Instrumentária',
      tipo: 'testemunha',
      assinado: true
    });
    // Se achou indício de duas testemunhas
    if (lower.split('testemunha').length > 2 || clean.includes('Testemunha 2') || clean.includes('2.')) {
      assinantes.push({
        id: 'wit-2',
        nome: 'Testemunha 2',
        documento: (cpfs.length > 4 && cpfs[4]) ? cpfs[4] : 'CPF Pendente',
        papel: 'Testemunha Instrumentária',
        tipo: 'testemunha',
        assinado: true
      });
    }
  }

  const prazos: ContractDeadline = {
    dataContrato,
    dataInicio: dataContrato,
    dataValidade: validade === 'Indeterminado' ? undefined : validade,
    prazoDeterminado: validade !== 'Indeterminado',
    duracaoMeses,
    diasAvisoPrevio,
    renovacaoAutomatica
  };

  const valores: ContractValue = {
    valorTotal,
    valorMensal,
    moeda: 'BRL',
    formaPagamento: 'Depósito / Boleto Bancário mensal',
    indiceReajuste,
    diaVencimento: 10
  };

  // Detectar Anomalias com o motor de regras
  const anomalias = detectContractAnomalies(tipo, prazos, valores, partes, assinantes);
  const diasRestantes = calculateDaysRemaining(prazos.dataValidade);

  let status: Contract['status'] = 'vigente';
  if (diasRestantes !== undefined) {
    if (diasRestantes < 0) {
      status = 'vencido';
    } else if (diasRestantes <= 30) {
      status = 'proximo_vencimento';
    }
  }

  const tituloFormatado = fileName 
    ? fileName.replace(/\.[^/.]+$/, "").replace(/[-_]/g, ' ') 
    : `Contrato de ${tipo.replace(/_/g, ' ').toUpperCase()}`;

  return {
    titulo: tituloFormatado,
    tipo,
    status,
    dataContrato,
    validade: prazos.dataValidade || 'Indeterminado',
    valores,
    prazos,
    partes,
    assinantesETestemunhas: assinantes,
    anomalias,
    diasParaVencer: diasRestantes,
    textoOriginal: clean.slice(0, 5000)
  };
}
