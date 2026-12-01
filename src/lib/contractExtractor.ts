import type {
  Contract,
  ContractAnomaly,
  ContractDeadline,
  ContractParty,
  ContractSigner,
  ContractType,
  ContractValue
} from '@/types/contract';

function normalizeForMatch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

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

  // 3. Ausência de Índice de Reajuste em contratos de longa duração (>= 12 meses)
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

// =========================================================================
// 1. EXTRATOR CONTEXTUAL DE VALORES MONETÁRIOS (ESPECIALMENTE LOCAÇÃO)
// =========================================================================

function parseBrazilianCurrency(raw: string): number | null {
  const cleaned = raw.trim().replace(/[.,;:\s]+$/, '').replace(/\s+/g, '');
  if (!cleaned) return null;

  let normalized = cleaned;
  if (cleaned.includes(',')) {
    // Formato brasileiro: 3.500,00 ou 3500,50
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    // Formato brasileiro sem centavos: 3.500 ou 1.200.000
    normalized = cleaned.replace(/\./g, '');
  } else if ((cleaned.match(/\./g) || []).length > 1) {
    // Múltiplos pontos: separadores de milhar
    normalized = cleaned.replace(/\./g, '');
  }

  const val = parseFloat(normalized);
  if (isNaN(val) || val <= 0) return null;
  return Math.round(val * 100) / 100;
}

interface MoneyCandidate {
  value: number;
  index: number;
  monthlyScore: number;
  totalScore: number;
  isExcludedFromMonthly: boolean;
}

function extractMonetaryValues(
  clean: string,
  tipo: ContractType,
  duracaoMeses: number
): { valorMensal?: number; valorTotal?: number } {
  const isRental = tipo === 'aluguel_residencial' || tipo === 'aluguel_comercial';
  const candidates: MoneyCandidate[] = [];

  // Captura R$ com quaisquer espaços/quebras, e também valores seguidos de "reais" sem R$
  const moneyPatterns = [
    /R\$\s*([\d]{1,3}(?:[.\s]\d{3})+(?:,\d{1,2})?|[\d]+(?:,\d{1,2})?|[\d]+(?:\.\d{1,2})?)/gi,
    /(?:valor(?:\s+mensal)?(?:\s+do\s+aluguel)?|aluguel(?:\s+mensal)?|sal[áa]rio|remunera[çc][ãa]o|honor[áa]rios)\s*(?:de|ser[áa]\s+de|fixado\s+em|:)?\s*([\d]{1,3}(?:\.\d{3})+(?:,\d{2})?|[\d]+,\d{2})\s*(?:\([^)]*\)\s*)?reais/gi
  ];

  const seenIndices = new Set<number>();

  for (const regex of moneyPatterns) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(clean)) !== null) {
      const idx = m.index;
      // Evita duplicar a mesma ocorrência capturada pelos dois padrões
      if (Array.from(seenIndices).some(prev => Math.abs(prev - idx) < 15)) {
        continue;
      }
      const val = parseBrazilianCurrency(m[1] || '');
      if (!val || val < 10) continue;
      seenIndices.add(idx);

      const beforeNear = normalizeForMatch(clean.slice(Math.max(0, idx - 85), idx));
      const beforeWide = normalizeForMatch(clean.slice(Math.max(0, idx - 220), idx));
      const afterNear = normalizeForMatch(clean.slice(idx + m[0].length, Math.min(clean.length, idx + m[0].length + 120)));

      let monthlyScore = 0;
      let totalScore = 0;
      let isExcludedFromMonthly = false;

      // Penalidades fortes imediatas (valores que NÃO são aluguel/mensalidade)
      const nonRentImmediate =
        /(?:caucao|deposito\s+caucao|garantia|seguro[\s-]?fianca|fianca|titulo\s+de\s+capitalizacao|condominio|taxa\s+condominial|iptu|taxa\s+de\s+(?:incendio|lixo|administracao|vistoria|pintura|manutencao|expediente|cadastro)|multa|penalidade|indenizacao|juros|mora|capital\s+social|valor\s+venal|valor\s+do\s+imovel|imovel\s+avaliado|desconto\s+(?:de|no\s+valor|por\s+pontualidade)|bonificacao\s+de|abatimento\s+de|custo\s+de\s+vistoria)[^.\n]{0,55}$/;

      if (nonRentImmediate.test(beforeNear)) {
        monthlyScore -= 140;
        isExcludedFromMonthly = true;
      }

      // Penalidade também se logo após o valor disser "(...) de caução / IPTU / condomínio / multa"
      if (/^(?:\s*\([^)]*\))?\s*(?:a\s+titulo\s+de\s+|referente\s+a[o]?\s+|de\s+)?(?:caucao|garantia|condominio|iptu|multa|taxa|desconto|bonificacao|seguro)/.test(afterNear)) {
        monthlyScore -= 130;
        isExcludedFromMonthly = true;
      }

      // Indicadores explícitos de VALOR TOTAL / GLOBAL
      if (/(?:valor\s+total|valor\s+global|montante\s+total|soma\s+total|preco\s+global|total\s+do\s+contrato|total\s+estimado|perfazendo(?:\s+o\s+total)?|valor\s+do\s+contrato)[^.\n]{0,55}$/.test(beforeNear)) {
        totalScore += 140;
        monthlyScore -= 95;
      } else if (/(?:valor\s+total|valor\s+global|montante\s+total|total\s+do\s+contrato)/.test(beforeWide) && !/(?:mensal|mensais|por\s+mes|aluguel)/.test(beforeNear)) {
        totalScore += 60;
      }

      if (/^(?:\s*\([^)]*\))?\s*(?:totais|total|globais|global|pelo\s+periodo\s+total|por\s+todo\s+o\s+periodo)/.test(afterNear)) {
        totalScore += 100;
        monthlyScore -= 70;
      }

      // Indicadores explícitos de VALOR MENSAL / ALUGUEL
      if (/(?:valor\s+(?:mensal\s+)?do\s+aluguel|aluguel\s+mensal|aluguel\s+inicial|aluguel\s+(?:ajustado|convencionado|contratado|fixado|estipulado|combinado)|aluguel\s+(?:sera|e)\s+de|preco\s+(?:mensal\s+)?do\s+aluguel|valor\s+da\s+locacao(?:\s+mensal)?|aluguel\s+de|aluguel\s+no\s+valor\s+de|aluguel\s*:)[^.\n]{0,65}$/.test(beforeNear)) {
        monthlyScore += 150;
      } else if (/(?:valor\s+mensal|remuneracao\s+mensal|salario(?:\s+mensal|\s+base|\s+bruto)?|honorarios\s+mensais|mensalidade|parcela\s+mensal|contraprestacao\s+mensal|retribuicao\s+mensal|valor\s+dos\s+servicos)[^.\n]{0,65}$/.test(beforeNear)) {
        monthlyScore += 130;
      } else if (isRental && /(?:aluguel|locacao|locativo|clausula.*(?:aluguel|preco|valor|pagamento))/.test(beforeWide) && !isExcludedFromMonthly) {
        monthlyScore += 55;
      }

      // Sufixos imediatos confirmando periodicidade mensal
      if (/^(?:\s*\([^)]*\))?\s*(?:mensais|mensal|por\s+mes|ao\s+mes|\/\s*mes|a\s+titulo\s+de\s+aluguel|reais\s+mensais|reais\s+por\s+mes)/.test(afterNear)) {
        monthlyScore += 85;
      }

      // Em locação, quando aparece "aluguel líquido" / "com pontualidade", preferimos o aluguel principal (ou se não houver outro, aceitamos)
      if (isRental && /(?:aluguel\s+bruto|aluguel\s+nominal|valor\s+base\s+do\s+aluguel)/.test(beforeNear)) {
        monthlyScore += 20;
      }

      candidates.push({
        value: val,
        index: idx,
        monthlyScore,
        totalScore,
        isExcludedFromMonthly
      });
    }
  }

  if (candidates.length === 0) {
    return { valorMensal: undefined, valorTotal: undefined };
  }

  // Selecionar melhor candidato para valorMensal
  const sortedMonthly = [...candidates].sort((a, b) => {
    if (b.monthlyScore !== a.monthlyScore) return b.monthlyScore - a.monthlyScore;
    return a.index - b.index;
  });

  let valorMensal: number | undefined;
  const bestMonthly = sortedMonthly[0];
  if (bestMonthly && bestMonthly.monthlyScore > 0) {
    valorMensal = bestMonthly.value;
  } else {
    // Fallback: primeiro candidato não excluído e não identificado como total
    const nonExcluded = candidates.find(c => !c.isExcludedFromMonthly && c.totalScore < 80);
    if (nonExcluded) {
      valorMensal = nonExcluded.value;
    } else if (candidates[0] && candidates[0].totalScore < 80) {
      valorMensal = candidates[0].value;
    }
  }

  // Selecionar melhor candidato para valorTotal
  const sortedTotal = [...candidates]
    .filter(c => c.totalScore > 0 && !c.isExcludedFromMonthly)
    .sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return b.value - a.value;
    });

  let valorTotal: number | undefined;
  if (sortedTotal.length > 0 && sortedTotal[0]) {
    const bestTotal = sortedTotal[0];
    if (!valorMensal || bestTotal.value >= valorMensal) {
      valorTotal = bestTotal.value;
    }
  }

  // Se achou apenas valorTotal e temos duracaoMeses, calcular valorMensal
  if (!valorMensal && valorTotal && duracaoMeses > 0) {
    valorMensal = Math.round((valorTotal / duracaoMeses) * 100) / 100;
  }

  // Se achou valorMensal e não há valorTotal explícito, estimar por duração
  if (valorMensal && !valorTotal && duracaoMeses > 0) {
    valorTotal = Math.round(valorMensal * duracaoMeses * 100) / 100;
  }

  return { valorMensal, valorTotal };
}

// =========================================================================
// 2. EXTRATOR REAL DE NOMES E PAPÉIS DAS PARTES (CONTRATANTE / LOCADOR / ETC.)
// =========================================================================

type PartyRole = ContractParty['tipoPapel'];

const ROLE_PATTERNS: { regex: RegExp; role: PartyRole }[] = [
  { regex: /\blocat[aá]ri[oa]s?\b|\binquilin[oa]s?\b/i, role: 'locatario' },
  { regex: /\blocador(?:a|es|as)?\b|\bpropriet[aá]ri[oa]s?\b|\bsenhori[oa]\b/i, role: 'locador' },
  { regex: /\bfiador(?:a|es|as)?\b|\bavalista[s]?\b|\bgarantidor(?:a|es)?\b/i, role: 'fiador' },
  { regex: /\bempregador(?:a|es)?\b/i, role: 'empregador' },
  { regex: /\bempregad[oa]s?\b|\btrabalhador(?:a)?\b|\bcolaborador(?:a)?\b/i, role: 'empregado' },
  { regex: /\bprestador(?:a|es)?\b/i, role: 'prestador' },
  { regex: /\bcontratad[oa]s?\b|\bfornecedor(?:a|es)?\b/i, role: 'contratada' },
  { regex: /\bcontratante[s]?\b|\btomador(?:a|es)?\b|\bcliente\b/i, role: 'contratante' }
];

function detectRoleFromText(text: string): PartyRole | null {
  for (const { regex, role } of ROLE_PATTERNS) {
    if (regex.test(text)) {
      return role;
    }
  }
  return null;
}

function cleanExtractedName(raw: string): string {
  let name = raw
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—•*:;.,()[\]0-9ºª]+/, '')
    .trim();

  // Remover prefixos jurídicos comuns antes do nome
  const leadingNoise = [
    /^(?:pelo\s+presente\s+instrumento[^,:\n]*[,:]\s*)/i,
    /^(?:de\s+um\s+lado[,:]?\s*)/i,
    /^(?:e\s*,?\s*de\s+outro\s+lado[,:]?\s*)/i,
    /^(?:e\s+como\s+)/i,
    /^(?:como\s+)/i,
    /^(?:na\s+qualidade\s+de\s+)/i,
    /^(?:qualifica[çc][ãa]o\s+d[oa]s?\s+)/i,
    /^(?:dados\s+d[oa]s?\s+)/i,
    /^(?:partes\s*:\s*)/i,
    /^(?:(?:o|a|os|as)\s+)?(?:locador(?:a|es|as)?|locat[áa]ri[oa]s?|inquilin[oa]s?|contratante[s]?|contratad[oa]s?|empregador(?:a)?|empregad[oa]|prestador(?:a)?|fiador(?:a|es|as)?|avalista)\s*(?:\([aoes]+\))?\s*[:\-–—]?\s*/i,
    /^(?:sr\.?|sra\.?|dr\.?|dra\.?)\s+/i,
    /^(?:a\s+empresa\s+|empresa\s+)/i,
    /^(?:nome\s*\/\s*raz[ãa]o\s+social|raz[ãa]o\s+social|nome\s+completo|nome)\s*[:\-–—]?\s*/i,
    /^(?:e\s+)/i
  ];

  let prev = '';
  while (prev !== name) {
    prev = name;
    for (const p of leadingNoise) {
      name = name.replace(p, '').trim();
    }
  }

  // Cortar antes de descritores de qualificação jurídica/civil
  const stopPatterns = [
    /\s*,\s*(?:brasileir[oa]|estrangeir[oa]|solteir[oa]|casad[oa]|divorciad[oa]|vi[úu]v[oa]|uni[ãa]o|maior|capaz|pessoa\s+jur[íi]dica|pessoa\s+f[íi]sica|sociedade|empresa|empres[áa]ri[oa]|inscrit[oa]|portador(?:a)?|detentor(?:a)?|residente|domiciliad[oa]|estabelecid[oa]|com\s+sede|sediad[oa]|nascid[oa]|doravante|adiante|neste\s+ato|representad[oa]|cpf|cnpj|rg|c\.?p\.?f|c\.?n\.?p\.?j|profiss[ãa]o|aut[ôo]nom[oa]|comerciante|engenheir[oa]|advogad[oa]|m[ée]dic[oa]|administrador)/i,
    /\s+(?:inscrit[oa]\s+no|portador(?:a)?\s+do|residente\s+e|com\s+sede\s+n|estabelecid[oa]\s+n|pessoa\s+jur[íi]dica|doravante\s+denominad|adiante\s+denominad|cpf\s*(?:\/mf)?\s*[:nº]|cnpj\s*(?:\/mf)?\s*[:nº])/i,
    /\s*\(\s*(?:cpf|cnpj|rg|doravante|locador|locat|contratant|contratad)/i,
    /\s*[-–—]\s*(?:cpf|cnpj|rg|locador|locat|contratant|contratad)/i,
    /\s*;\s*/,
    /\s*\n/
  ];

  for (const stop of stopPatterns) {
    const match = name.match(stop);
    if (match && match.index !== undefined && match.index > 0) {
      name = name.slice(0, match.index).trim();
    }
  }

  // Limpar pontuação final (preservando S.A. / S/A)
  name = name.replace(/[\s,;:–—\-(]+$/, '').trim();
  if (name.endsWith('.') && !/\b(?:S\.A\.|LTDA\.|CIA\.|ME\.|EPP\.)$/i.test(name)) {
    name = name.replace(/\.+$/, '').trim();
  }

  // Validar se parece um nome/razão social real
  if (name.length < 3 || name.length > 110) return '';
  if (/^\d[\d.\-\/\s]+$/.test(name)) return ''; // Apenas números
  const norm = normalizeForMatch(name);
  const invalidExact = [
    'cpf', 'cnpj', 'rg', 'locador', 'locadora', 'locadores', 'locatario', 'locataria', 'locatarios',
    'contratante', 'contratada', 'contratado', 'empregador', 'empregado', 'fiador', 'fiadora',
    'prestador', 'prestadora', 'assinatura', 'testemunha', 'testemunhas', 'clausula', 'objeto',
    'contrato', 'partes', 'identificacao', 'qualificacao', 'representante', 'nao informado'
  ];
  if (invalidExact.includes(norm)) return '';
  if (/^(?:clausula|paragrafo|artigo|capitulo|secao|anexo)\b/i.test(norm)) return '';

  return name;
}

function getDefaultRolesForType(tipo: ContractType): [PartyRole, PartyRole] {
  if (tipo === 'aluguel_residencial' || tipo === 'aluguel_comercial') {
    return ['locador', 'locatario'];
  }
  if (tipo === 'trabalho_clt' || tipo === 'temporario') {
    return ['empregador', 'empregado'];
  }
  if (tipo === 'trabalho_pj') {
    return ['contratante', 'prestador'];
  }
  return ['contratante', 'contratada'];
}

function extractPartiesFromText(clean: string, tipo: ContractType): ContractParty[] {
  const parties: ContractParty[] = [];
  const seenRepresentativeDocs = new Set<string>();
  const [defaultRole1, defaultRole2] = getDefaultRolesForType(tipo);

  // Isolar preâmbulo (antes da Cláusula Primeira / Do Objeto) para evitar ruído do corpo do contrato
  const clauseStartMatch = clean.match(/\n\s*(?:cl[áa]usula\s+(?:primeira|1[ªº.]?)|1\s*[\.\-–]\s*do\s+objeto|do\s+objeto\s*\n)/i);
  const preamble = clauseStartMatch && clauseStartMatch.index && clauseStartMatch.index > 150
    ? clean.slice(0, Math.min(clauseStartMatch.index + 80, 6500))
    : clean.slice(0, Math.min(clean.length, 4500));

  const addPartyIfNew = (nomeRaw: string, documento: string, role: PartyRole, email?: string) => {
    const nome = cleanExtractedName(nomeRaw);
    const cleanDoc = documento.trim();

    if (!nome && !cleanDoc) return;

    const normName = normalizeForMatch(nome);

    // Verificar se já existe parte com mesmo documento ou nome muito semelhante
    const existing = parties.find(p => {
      if (cleanDoc && p.documento && p.documento === cleanDoc) return true;
      if (normName && normalizeForMatch(p.nome) === normName) return true;
      return false;
    });

    if (existing) {
      // Enriquecer registro existente se estava sem nome real ou sem documento
      if ((!existing.nome || existing.nome.startsWith('Parte ')) && nome) {
        existing.nome = nome;
      }
      if (!existing.documento && cleanDoc) {
        existing.documento = cleanDoc;
      }
      if (!existing.email && email) {
        existing.email = email;
      }
      return;
    }

    parties.push({
      id: `party-${parties.length + 1}`,
      nome: nome || `Parte ${parties.length + 1}`,
      documento: cleanDoc,
      tipoPapel: role,
      email
    });
  };

  // --- ESTRATÉGIA 1: Blocos com rótulo explícito (ex: "LOCADOR(A): Fulano...", "LOCATÁRIOS: Sávio... e Damirys...") ---
  const labelHeaderRegex =
    /(?:^|\n|\s{2,})(?:(?:o|a|os|as)\s+)?(locador(?:a|es|as)?|locat[áa]ri[oa]s?|inquilin[oa]s?|contratante[s]?|contratad[oa]s?|empregador(?:a)?|empregad[oa]s?|prestador(?:a|es)?|fiador(?:a|es|as)?|avalista[s]?)(?:\s*\([aoes\/]+\))?\s*[:\-–—]\s*/gi;

  const headerMatches: { role: PartyRole; start: number; contentStart: number }[] = [];
  let hm: RegExpExecArray | null;
  while ((hm = labelHeaderRegex.exec(preamble)) !== null) {
    const role = detectRoleFromText(hm[1] || '');
    if (role) {
      headerMatches.push({
        role,
        start: hm.index,
        contentStart: hm.index + hm[0].length
      });
    }
  }

  for (let i = 0; i < headerMatches.length; i++) {
    const current = headerMatches[i];
    const next = headerMatches[i + 1];
    const blockEnd = next ? next.start : Math.min(preamble.length, current.contentStart + 900);
    const block = preamble.slice(current.contentStart, blockEnd).trim();
    if (!block) continue;

    // Verificar se há múltiplos CPFs/CNPJs neste bloco (ex: dois locatários no mesmo bloco!)
    const docRegex = /\b(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}|\d{3}\.\d{3}\.\d{3}-\d{2})\b/g;
    const docsInBlock: { doc: string; index: number }[] = [];
    let dm: RegExpExecArray | null;
    while ((dm = docRegex.exec(block)) !== null) {
      docsInBlock.push({ doc: dm[1], index: dm.index });
    }

    const emailMatch = block.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);

    if (docsInBlock.length <= 1) {
      // Uma parte no bloco: nome está no início do bloco
      const candidateName = block.slice(0, 180);
      addPartyIfNew(candidateName, docsInBlock[0]?.doc || '', current.role, emailMatch?.[0]);
    } else {
      // Múltiplas partes no mesmo bloco (ex: Locatário 1 e Locatário 2, ou Empresa + Representante)
      // Segmentar o bloco por cada documento encontrado
      let cursor = 0;
      for (let dIdx = 0; dIdx < docsInBlock.length; dIdx++) {
        const docInfo = docsInBlock[dIdx];
        const seg = block.slice(cursor, docInfo.index);

        // Se o segmento indica representante legal da empresa anterior ("representada por ..."), anexar como representanteLegal em vez de nova parte
        if (dIdx > 0 && /(?:representad[oa]\s+(?:neste\s+ato\s+)?por|por\s+seu\s+(?:s[óo]cio|diretor|procurador|administrador))/i.test(seg)) {
          const repMatch = seg.match(/(?:representad[oa]\s+(?:neste\s+ato\s+)?por|s[óo]cio|diretor|procurador|administrador)[^A-ZÀ-Ú]*([A-ZÀ-Ú][^\n,;]{3,80})/i);
          const repName = repMatch ? cleanExtractedName(repMatch[1]) : '';
          const lastParty = parties[parties.length - 1];
          if (lastParty && repName && !lastParty.representanteLegal) {
            lastParty.representanteLegal = repName;
          }
          seenRepresentativeDocs.add(docInfo.doc);
          cursor = docInfo.index + docInfo.doc.length;
          continue;
        }

        // Em segmentos subsequentes (ex: "; e DAMIRYS ..., CPF ..."), pegar após último ponto-e-vírgula, quebra de linha ou " e "
        let rawName = seg;
        if (dIdx > 0) {
          const splitParts = seg.split(/(?:\n|;\s*|\be\s+(?=[A-ZÀ-Ú]{2,}))/);
          rawName = splitParts[splitParts.length - 1] || seg;
        }

        const segEmail = block.slice(cursor, Math.min(block.length, docInfo.index + 120)).match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0];
        addPartyIfNew(rawName, docInfo.doc, current.role, segEmail);
        cursor = docInfo.index + docInfo.doc.length;
      }
    }
  }

  // --- ESTRATÉGIA 2: Cláusulas com "doravante denominado(a) ..." ou ancoradas em CPF/CNPJ no preâmbulo ---
  const docGlobalRegex = /\b(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}|\d{3}\.\d{3}\.\d{3}-\d{2})\b/g;
  const allPreambleDocs: { doc: string; index: number }[] = [];
  let dg: RegExpExecArray | null;
  while ((dg = docGlobalRegex.exec(preamble)) !== null) {
    allPreambleDocs.push({ doc: dg[1], index: dg.index });
  }

  for (let i = 0; i < allPreambleDocs.length; i++) {
    const { doc, index } = allPreambleDocs[i];
    // Já capturado na Estratégia 1 (como parte ou representante legal)?
    if (parties.some(p => p.documento === doc) || seenRepresentativeDocs.has(doc)) continue;

    const prevEnd = i > 0 ? allPreambleDocs[i - 1].index + allPreambleDocs[i - 1].doc.length : 0;
    const beforeSlice = preamble.slice(Math.max(prevEnd, index - 280), index);
    const afterSlice = preamble.slice(index + doc.length, Math.min(preamble.length, index + doc.length + 260));

    // Ignorar CPF se for claramente representante legal do CNPJ imediatamente anterior
    if (doc.length === 14 && /(?:representad[oa]\s+(?:neste\s+ato\s+)?por|neste\s+ato\s+representad[oa]|por\s+interm[ée]dio\s+de\s+seu|s[óo]cio[- ]administrador|procurador(?:a)?)/i.test(beforeSlice)) {
      const repMatch = beforeSlice.match(/(?:representad[oa]\s+(?:neste\s+ato\s+)?por|s[óo]cio[- ]administrador|procurador(?:a)?)\s*(?:sr\.?a?\.?\s*)?([A-ZÀ-Ú][^\n,;]{3,80})/i);
      const repName = repMatch ? cleanExtractedName(repMatch[1]) : '';
      const lastParty = parties[parties.length - 1];
      if (lastParty && repName && !lastParty.representanteLegal) {
        lastParty.representanteLegal = repName;
      }
      continue;
    }

    // Determinar papel a partir de "doravante denominado(a) X" após o documento, ou menção anterior
    const doravanteMatch = afterSlice.match(/(?:doravante|adiante|simplesmente)\s+(?:denominad[oa]s?|chamad[oa]s?|designad[oa]s?)[^.\n;]{0,60}/i);
    let role: PartyRole | null = doravanteMatch ? detectRoleFromText(doravanteMatch[0]) : null;
    if (!role) role = detectRoleFromText(beforeSlice);
    if (!role) {
      role = parties.length === 0 ? defaultRole1 : defaultRole2;
    }

    // Extrair o nome da parte a partir do início da frase/parágrafo antes do documento
    const segments = beforeSlice.split(/(?:\n\s*\n|;\s*|\.\s+(?=[A-ZÀ-Ú]))/);
    const candidateSegment = segments[segments.length - 1] || beforeSlice;

    // Também checar caso tenha "e NOME, brasileiro..."
    const nameMatch = candidateSegment.match(/(?:^|\n|,\s+e\s+|\be\s+)([A-ZÀ-Ú][A-Za-zÀ-ÿ0-9&.\-\s]{2,100}?)(?=\s*,\s*(?:brasileir|estrangeir|solteir|casad|divorciad|vi[úu]v|pessoa\s+jur|empresa|sociedade|inscrit|portador|residente|estabelecid|com\s+sede|cpf|cnpj|rg)|\s+(?:inscrit|portador|pessoa\s+jur|cpf|cnpj)|\s*\(|$)/i);
    const extractedName = nameMatch ? nameMatch[1] : candidateSegment;

    const emailMatch = afterSlice.slice(0, 140).match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    addPartyIfNew(extractedName, doc, role, emailMatch?.[0]);
  }

  // --- ESTRATÉGIA 3: Bloco de Assinaturas (se ainda faltar alguma parte ou nome real) ---
  const tail = clean.slice(Math.floor(clean.length * 0.6));
  const sigLines = tail.split('\n').map(l => l.trim()).filter(Boolean);
  for (let i = 0; i < sigLines.length; i++) {
    const line = sigLines[i];
    if (/^(?:locador(?:a|es)?|locat[áa]ri[oa]s?|contratante|contratad[oa]|empregador(?:a)?|empregad[oa]|fiador(?:a)?|prestador(?:a)?)$/i.test(line)) {
      const role = detectRoleFromText(line);
      if (!role) continue;
      // Nome pode estar na linha anterior (acima do papel) ou na linha seguinte
      const above = sigLines[i - 1] || '';
      const below = sigLines[i + 1] || '';
      const aboveClean = /^[_.\-\s]+$/.test(above) ? '' : cleanExtractedName(above);
      const belowClean = /^[_.\-\s]+$/.test(below) || /^(?:cpf|cnpj|rg)/i.test(below) ? '' : cleanExtractedName(below);
      const chosenName = aboveClean || belowClean;
      const nearbyText = `${sigLines[i - 1] || ''} ${sigLines[i + 1] || ''} ${sigLines[i + 2] || ''}`;
      const docMatch = nearbyText.match(/\b(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}|\d{3}\.\d{3}\.\d{3}-\d{2})\b/);
      if (chosenName) {
        addPartyIfNew(chosenName, docMatch?.[1] || '', role);
      }
    }
  }

  // Fallback final caso nenhum documento ou rótulo tenha sido detectado
  if (parties.length === 0) {
    parties.push({
      id: 'party-1',
      nome: tipo.includes('aluguel') ? 'Locador (Não identificado)' : 'Contratante (Não identificado)',
      documento: '',
      tipoPapel: defaultRole1
    });
  }

  return parties;
}

// =========================================================================
// 3. EXTRATOR DE ASSINANTES LEGAIS E TESTEMUNHAS
// =========================================================================

function extractSignersAndWitnesses(
  clean: string,
  partes: ContractParty[],
  dataContrato: string
): ContractSigner[] {
  const assinantes: ContractSigner[] = [];
  const lower = normalizeForMatch(clean);

  // 1. Assinantes Legais derivados das próprias partes qualificadas (com seus nomes reais!)
  for (let i = 0; i < partes.length; i++) {
    const p = partes[i];
    const signerName = p.representanteLegal || p.nome;
    const roleLabelMap: Record<PartyRole, string> = {
      locador: 'Locador',
      locatario: 'Locatário',
      fiador: 'Fiador',
      contratante: 'Contratante',
      contratada: 'Contratada',
      empregador: 'Empregador',
      empregado: 'Empregado',
      prestador: 'Prestador de Serviços'
    };

    assinantes.push({
      id: `sig-${i + 1}`,
      nome: signerName,
      documento: p.documento || 'Não informado',
      papel: p.representanteLegal
        ? `Representante Legal (${roleLabelMap[p.tipoPapel]})`
        : roleLabelMap[p.tipoPapel],
      tipo: 'assinante_legal',
      assinado: true,
      dataAssinatura: dataContrato
    });
  }

  // 2. Testemunhas reais na seção de TESTEMUNHAS
  const witIndex = lower.lastIndexOf('testemunha');
  if (witIndex !== -1) {
    const witSection = clean.slice(witIndex);
    const witLines = witSection.split('\n').map(l => l.trim()).filter(Boolean);
    const extractedWitnesses: { nome: string; doc: string }[] = [];

    for (let i = 0; i < witLines.length; i++) {
      const line = witLines[i];
      if (/^testemunhas?\s*:?$/i.test(line)) continue;
      if (/^[_.\-\s]+$/.test(line)) continue;

      // Padrão "1. Nome Completo - CPF: 123.456.789-00" ou "Nome: Fulano"
      const docInLine = line.match(/\b(\d{3}\.\d{3}\.\d{3}-\d{2})\b/)?.[1];
      const nextLine = witLines[i + 1] || '';
      const docInNext = nextLine.match(/\b(\d{3}\.\d{3}\.\d{3}-\d{2})\b/)?.[1];

      if (/^(?:cpf|rg)\b/i.test(line)) continue;

      const cleanedWitName = cleanExtractedName(line);
      if (cleanedWitName && cleanedWitName.split(' ').length >= 2) {
        extractedWitnesses.push({
          nome: cleanedWitName,
          doc: docInLine || docInNext || 'CPF Pendente'
        });
      }
      if (extractedWitnesses.length >= 2) break;
    }

    if (extractedWitnesses.length > 0) {
      extractedWitnesses.forEach((w, idx) => {
        assinantes.push({
          id: `wit-${idx + 1}`,
          nome: w.nome,
          documento: w.doc,
          papel: `Testemunha ${idx + 1}`,
          tipo: 'testemunha',
          assinado: true
        });
      });
    } else {
      // Fallback caso seção "Testemunhas:" exista mas sem nomes preenchidos ainda
      const cpfsInWit = witSection.match(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g) || [];
      assinantes.push({
        id: 'wit-1',
        nome: 'Testemunha 1',
        documento: cpfsInWit[0] || 'CPF Pendente',
        papel: 'Testemunha Instrumentária',
        tipo: 'testemunha',
        assinado: true
      });
      if (lower.slice(witIndex).split('testemunha').length > 2 || cpfsInWit.length >= 2 || /2[\.\)\-]/.test(witSection)) {
        assinantes.push({
          id: 'wit-2',
          nome: 'Testemunha 2',
          documento: cpfsInWit[1] || 'CPF Pendente',
          papel: 'Testemunha Instrumentária',
          tipo: 'testemunha',
          assinado: true
        });
      }
    }
  }

  return assinantes;
}

// =========================================================================
// FUNÇÃO PRINCIPAL DE EXTRAÇÃO
// =========================================================================

/**
 * Extrator que analisa o texto do contrato (regex + parsing heurístico e NLP estruturado)
 */
export function extractContractFromText(rawText: string, fileName?: string): Partial<Contract> {
  const clean = rawText.replace(/\r\n/g, '\n');
  const lower = clean.toLowerCase();
  const norm = normalizeForMatch(clean);

  // 1. Detectar Tipo
  let tipo: ContractType = 'prestacao_servicos';
  if (norm.includes('locacao') || norm.includes('aluguel') || norm.includes('locador') || norm.includes('locatario')) {
    tipo = (norm.includes('comercial') || norm.includes('nao residencial') || norm.includes('ponto comercial') || norm.includes('sala comercial') || norm.includes('galpao'))
      ? 'aluguel_comercial'
      : 'aluguel_residencial';
  } else if (norm.includes('trabalho temporario') || norm.includes('lei 6.019') || norm.includes('temporario')) {
    tipo = 'temporario';
  } else if (norm.includes('clt') || norm.includes('carteira de trabalho') || norm.includes('empregado') || norm.includes('empregador')) {
    tipo = 'trabalho_clt';
  } else if (norm.includes('prestacao de servicos') && (norm.includes('pessoa juridica') || /\bpj\b/.test(norm))) {
    tipo = 'trabalho_pj';
  } else if (norm.includes('confidencialidade') || /\bnda\b/.test(norm) || norm.includes('sigilo')) {
    tipo = 'nda';
  } else if (norm.includes('fornecimento')) {
    tipo = 'fornecimento';
  }

  // 2. Extrair Datas (DD/MM/AAAA ou "DD de Mês de AAAA")
  const dateRegex = /\b(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{4})\b/g;
  const datesFound: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = dateRegex.exec(clean)) !== null) {
    const dayNum = parseInt(match[1], 10);
    const monthNum = parseInt(match[2], 10);
    const yearNum = parseInt(match[3], 10);
    if (dayNum >= 1 && dayNum <= 31 && monthNum >= 1 && monthNum <= 12 && yearNum >= 1990 && yearNum <= 2060) {
      datesFound.push(`${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`);
    }
  }

  const monthNames: Record<string, string> = {
    janeiro: '01', fevereiro: '02', marco: '03', abril: '04', maio: '05', junho: '06',
    julho: '07', agosto: '08', setembro: '09', outubro: '10', novembro: '11', dezembro: '12'
  };
  const dateExtRegex = /(\d{1,2})\s+de\s+(janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+de\s+(\d{4})/gi;
  while ((match = dateExtRegex.exec(clean)) !== null) {
    const day = match[1].padStart(2, '0');
    const month = monthNames[normalizeForMatch(match[2])];
    const year = match[3];
    if (month) {
      datesFound.push(`${year}-${month}-${day}`);
    }
  }

  const dataContrato: string = datesFound[0] || new Date().toISOString().split('T')[0];

  // Prazo e validade
  let validade = 'Indeterminado';
  let duracaoMeses = 12;
  const mesesMatch = norm.match(/(?:prazo\s+(?:de|da\s+locacao\s+e\s+de|inicial\s+de)|vigencia\s+de|duracao\s+de)?\s*(\d{1,3})\s*(?:\([^)]*\)\s*)?(meses|mes)\b/i);
  if (mesesMatch) {
    const parsed = parseInt(mesesMatch[1], 10);
    if (parsed > 0 && parsed <= 240) {
      duracaoMeses = parsed;
    }
  } else {
    const anosMatch = norm.match(/(?:prazo\s+de|vigencia\s+de|duracao\s+de)\s*(\d{1,2})\s*(?:\([^)]*\)\s*)?(?:anos?)\b/i);
    if (anosMatch) {
      duracaoMeses = parseInt(anosMatch[1], 10) * 12;
    }
  }

  if (datesFound.length > 1) {
    // Pegar a data mais futura encontrada (evitando datas de nascimento ou datas antigas)
    const futureOrLater = datesFound.filter(d => d >= dataContrato);
    validade = futureOrLater.length > 1
      ? futureOrLater.sort()[futureOrLater.length - 1]
      : datesFound[datesFound.length - 1];
  } else if (duracaoMeses && dataContrato) {
    const d = new Date(dataContrato);
    if (!isNaN(d.getTime())) {
      d.setMonth(d.getMonth() + duracaoMeses);
      validade = d.toISOString().split('T')[0];
    }
  }

  // 3. Extrair Valores (com inteligência contextual para locação e demais modelos)
  const { valorMensal, valorTotal } = extractMonetaryValues(clean, tipo, duracaoMeses);

  // Detectar Reajuste
  let indiceReajuste: ContractValue['indiceReajuste'] = 'Sem reajuste';
  if (norm.includes('ipca')) indiceReajuste = 'IPCA';
  else if (norm.includes('igp-m') || norm.includes('igpm')) indiceReajuste = 'IGP-M';
  else if (norm.includes('inpc')) indiceReajuste = 'INPC';
  else if (norm.includes('fipe')) indiceReajuste = 'FIPE';

  // Detectar Dia de Vencimento
  let diaVencimento = 10;
  const vencMatch = norm.match(/(?:ate\s+o\s+dia|todo\s+dia|vencimento\s+no\s+dia|dia\s+de\s+vencimento\s*:?)\s+(\d{1,2})\b/i);
  if (vencMatch) {
    const dNum = parseInt(vencMatch[1], 10);
    if (dNum >= 1 && dNum <= 31) diaVencimento = dNum;
  }

  // Detectar Garantia (Locação)
  let garantiaTipo: ContractValue['garantiaTipo'] | undefined;
  if (norm.includes('seguro fianca') || norm.includes('seguro-fianca')) garantiaTipo = 'seguro_fianca';
  else if (norm.includes('caucao')) garantiaTipo = 'caucao';
  else if (norm.includes('fiador')) garantiaTipo = 'fiador';

  // 4. Extrair Prazos
  const renovacaoAutomatica =
    norm.includes('renovacao automatica') ||
    norm.includes('renovara automaticamente') ||
    norm.includes('renova-se automaticamente') ||
    norm.includes('prorrogacao automatica');

  let diasAvisoPrevio = 30;
  const avisoMatch =
    norm.match(/aviso\s+previo\s+(?:de\s+)?(\d+)\s+dias/i) ||
    norm.match(/antecedencia\s+(?:minima\s+)?(?:de\s+)?(\d+)\s+dias/i);
  if (avisoMatch) {
    diasAvisoPrevio = parseInt(avisoMatch[1], 10);
  }

  // 5. Extrair Partes com Nomes Reais e Papéis Corretos
  const partes = extractPartiesFromText(clean, tipo);

  // 6. Extrair Assinantes Legais e Testemunhas com Nomes Reais
  const assinantes = extractSignersAndWitnesses(clean, partes, dataContrato);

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
    formaPagamento: lower.includes('pix')
      ? 'Transferência Pix'
      : lower.includes('boleto')
        ? 'Boleto Bancário mensal'
        : 'Depósito / Boleto Bancário mensal',
    indiceReajuste,
    diaVencimento,
    garantiaTipo
  };

  // Detectar Anomalias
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
    ? fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ').replace(/\s{2,}/g, ' ').trim()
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
    textoOriginal: clean.slice(0, 15000)
  };
}
