import type {
  Contract,
  ContractAnomaly,
  ContractDeadline,
  ContractParty,
  ContractSigner,
  ContractTopic,
  ContractType,
  ContractValue
} from '@/types/contract';

function normalizeForMatch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function normalizeDoc(doc: string): string {
  return doc.replace(/\s+/g, '');
}

const CPF_REGEX_STR = '\\d{3}\\.\\d{3}\\.\\d{3}\\s*-\\s*\\d{2}';
const CNPJ_REGEX_STR = '\\d{2}\\.\\d{3}\\.\\d{3}\\s*\\/\\s*\\d{4}\\s*-\\s*\\d{2}';
const DOC_REGEX_GLOBAL = new RegExp(`(${CNPJ_REGEX_STR}|${CPF_REGEX_STR})`, 'g');

function stripHeadersAndFooters(rawText: string): string {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const filtered: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      filtered.push('');
      continue;
    }
    // Remove rodapés/cabeçalhos repetitivos de plataformas de assinatura (ZapSign, DocuSign, Clicksign, etc.)
    if (
      /^ZapSign\s+[0-9a-f-]{16,}/i.test(trimmed) ||
      /Documento assinado eletronicamente,\s*conforme\s*MP\s*2\.200/i.test(trimmed) ||
      /^DocuSign Envelope ID:/i.test(trimmed) ||
      /^Página\s+\d+\s+de\s+\d+$/i.test(trimmed)
    ) {
      continue;
    }
    filtered.push(trimmed);
  }

  return filtered.join('\n').replace(/\n{3,}/g, '\n\n').trim();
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

  // 1. Ausência de testemunhas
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

  // 3. Ausência de Índice de Reajuste (>= 12 meses)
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

  // 5. Partes com dados incompletos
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

  // 6. Contrato temporário > 180 dias (6 meses)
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
// 1. PARSER DE QUADRO RESUMO / TÓPICOS ESTRUTURADOS
// =========================================================================

interface TopicDefinition {
  chave: string;
  titulo: string;
  categoria: ContractTopic['categoria'];
  headerRegex: RegExp;
}

const SUMMARY_TOPIC_DEFS: TopicDefinition[] = [
  {
    chave: 'locador',
    titulo: 'Locador',
    categoria: 'partes',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:qualifica[çc][ãa]o\s+d[oa]\s+)?locador(?:a|es|as)?\s*(?:\([aoes\/]+\))?\s*[:\-–—]/i
  },
  {
    chave: 'locatario',
    titulo: 'Locatário(s)',
    categoria: 'partes',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:qualifica[çc][ãa]o\s+d[oa]s?\s+)?(?:locat[áa]ri[oa]s?|inquilin[oa]s?)\s*(?:\([aoes\/]+\))?\s*[:\-–—]/i
  },
  {
    chave: 'fiador',
    titulo: 'Fiador(es)',
    categoria: 'partes',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:fiador(?:a|es|as)?|avalista[s]?)\s*(?:\([aoes\/]+\))?\s*[:\-–—]/i
  },
  {
    chave: 'contratante',
    titulo: 'Contratante',
    categoria: 'partes',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:contratante[s]?|tomador(?:a)?)\s*(?:\([aoes\/]+\))?\s*[:\-–—]/i
  },
  {
    chave: 'contratada',
    titulo: 'Contratada',
    categoria: 'partes',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:contratad[oa]s?|prestador(?:a)?)\s*(?:\([aoes\/]+\))?\s*[:\-–—]/i
  },
  {
    chave: 'empregador',
    titulo: 'Empregador',
    categoria: 'partes',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?empregador(?:a)?\s*(?:\([aoes\/]+\))?\s*[:\-–—]/i
  },
  {
    chave: 'empregado',
    titulo: 'Empregado',
    categoria: 'partes',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:empregad[oa]|colaborador(?:a)?)\s*(?:\([aoes\/]+\))?\s*[:\-–—]/i
  },
  {
    chave: 'objeto',
    titulo: 'Objeto / Imóvel',
    categoria: 'imovel',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:objeto(?:\s+da\s+loca[çc][ãa]o)?|im[óo]vel(?:\s+locado)?|descri[çc][ãa]o\s+do\s+im[óo]vel)\s*[:\-–—]?/i
  },
  {
    chave: 'prazo_locacao',
    titulo: 'Prazo de Locação / Vigência',
    categoria: 'prazos',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:prazo\s+(?:de\s+|da\s+)?loca[çc][ãa]o|prazo\s+contratual|prazo\s+e\s+vig[êe]ncia|vig[êe]ncia(?:\s+da\s+loca[çc][ãa]o)?|prazo)\s*[:\-–—]?/i
  },
  {
    chave: 'valor',
    titulo: 'Valor do Aluguel / Remuneração',
    categoria: 'financeiro',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:valor(?:\s+(?:mensal\s+)?do\s+aluguel|\s+da\s+loca[çc][ãa]o|\s+mensal)?|aluguel(?:\s+mensal)?|pre[çc]o|remunera[çc][ãa]o)\s*[:\-–—]?/i
  },
  {
    chave: 'data_posse',
    titulo: 'Data de Posse / Entrega',
    categoria: 'prazos',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:data\s+de\s+posse|entrega\s+das\s+chaves|posse\s+do\s+im[óo]vel|in[íi]cio\s+da\s+loca[çc][ãa]o)\s*[:\-–—]?/i
  },
  {
    chave: 'data_pagamento',
    titulo: 'Data e Forma de Pagamento',
    categoria: 'financeiro',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:data\s+de\s+pagamento|vencimento(?:\s+do\s+aluguel)?|forma\s+de\s+pagamento|condi[çc][õo]es\s+de\s+pagamento|pagamento)\s*[:\-–—]?/i
  },
  {
    chave: 'reajuste',
    titulo: 'Reajuste',
    categoria: 'financeiro',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:reajuste(?:\s+anual|\s+do\s+aluguel)?|[íi]ndice\s+de\s+reajuste)\s*[:\-–—]?/i
  },
  {
    chave: 'garantia',
    titulo: 'Modalidade de Garantia',
    categoria: 'juridico',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:modalida(?:de|e)\s+de\s+garantia|garantia(?:\s+locat[íi]cia)?)\s*[:\-–—]?/i
  },
  {
    chave: 'corretagem',
    titulo: 'Corretagem / Imobiliária',
    categoria: 'financeiro',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:corretagem|imobili[áa]ria|intermedia[çc][ãa]o)\s*[:\-–—]?/i
  },
  {
    chave: 'foro',
    titulo: 'Foro',
    categoria: 'juridico',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?foro(?:\s+de\s+elei[çc][ãa]o)?\s*[:\-–—]?/i
  },
  {
    chave: 'anexo',
    titulo: 'Anexos',
    categoria: 'juridico',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?anexos?\s*[:\-–—]?/i
  },
  {
    chave: 'assinatura',
    titulo: 'Local e Data de Assinatura',
    categoria: 'juridico',
    headerRegex: /^(?:\d{1,2}\s*[.\-–—)]\s*)?(?:local\s+e\s+data\s+(?:de\s+|da\s+)?assinatura|data\s+de\s+assinatura)\s*[:\-–—]?/i
  }
];

function extractRawSectionsFromSummary(clean: string): Map<string, { def: TopicDefinition; content: string }> {
  const sections = new Map<string, { def: TopicDefinition; content: string }>();

  // Limitar a busca de Quadro Resumo ao início do documento (até "Considerando que" ou "Cláusula Primeira" ou "1 Objeto e Destinação")
  const bodyStopMatch = clean.match(/\n\s*(?:considerando\s+que\s*:|cl[áa]usula\s+(?:primeira|1[ªº.]?)|1\.1\s+objeto|resolvem\s+celebrar)/i);
  const searchRegion = bodyStopMatch && bodyStopMatch.index && bodyStopMatch.index > 300
    ? clean.slice(0, bodyStopMatch.index)
    : clean.slice(0, Math.min(clean.length, 6500));

  const lines = searchRegion.split('\n');
  let activeDef: TopicDefinition | null = null;
  let buffer: string[] = [];

  const flush = () => {
    if (!activeDef) return;
    const text = buffer
      .join(' ')
      .replace(/\s+/g, ' ')
      .replace(/\s+([,.;:])/g, '$1')
      .trim();
    if (text && !sections.has(activeDef.chave)) {
      sections.set(activeDef.chave, { def: activeDef, content: text });
    }
    buffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Ignorar títulos macro como "I - QUADRO RESUMO" ou "CONTRATO DE LOCAÇÃO..."
    if (/^(?:I\s*[-–—]\s*quadro\s+resumo|quadro\s+resumo|contrato\s+de\s+loca[çc][ãa]o)/i.test(line)) {
      continue;
    }

    let matchedDef: TopicDefinition | null = null;
    let inlineRemainder = '';

    for (const def of SUMMARY_TOPIC_DEFS) {
      const m = line.match(def.headerRegex);
      if (m) {
        // Evitar falsos positivos no meio de frases longas se não começar com número nem terminar o rótulo com ":" ou "–"
        const matchedHeader = m[0];
        const hasNumberPrefix = /^\d{1,2}\s*[.\-–—)]/.test(line);
        const hasDelimiter = /[:\-–—]$/.test(matchedHeader.trim());
        const isWholeLineHeader = matchedHeader.trim().length === line.length;

        if (hasNumberPrefix || hasDelimiter || isWholeLineHeader) {
          matchedDef = def;
          inlineRemainder = line.slice(matchedHeader.length).trim();
          break;
        }
      }
    }

    if (matchedDef) {
      flush();
      activeDef = matchedDef;
      if (inlineRemainder) {
        buffer.push(inlineRemainder);
      }
    } else if (activeDef) {
      // Parar se encontrar outra seção numerada que não está na lista (ex: "13. OBSERVAÇÕES:")
      if (/^\d{1,2}\s*[.\-–—)]\s*[A-ZÀ-Ú]{3,}/.test(line)) {
        flush();
        activeDef = null;
      } else {
        buffer.push(line);
      }
    }
  }

  flush();
  return sections;
}

// =========================================================================
// 2. EXTRATOR CONTEXTUAL DE DATAS (ASSINATURA, INÍCIO/POSSE E TÉRMINO)
// =========================================================================

const MONTH_MAP: Record<string, string> = {
  janeiro: '01',
  fevereiro: '02',
  marco: '03',
  abril: '04',
  maio: '05',
  junho: '06',
  julho: '07',
  agosto: '08',
  setembro: '09',
  outubro: '10',
  novembro: '11',
  dezembro: '12'
};

function extractDatesFromSnippet(snippet: string): string[] {
  const dates: string[] = [];

  const numRegex = /\b(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{4})\b/g;
  let m: RegExpExecArray | null;
  while ((m = numRegex.exec(snippet)) !== null) {
    const d = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10);
    const y = parseInt(m[3], 10);
    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12 && y >= 1990 && y <= 2060) {
      dates.push(`${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`);
    }
  }

  const extRegex = /(\d{1,2})\s+de\s+(janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+de\s+(\d{4})/gi;
  while ((m = extRegex.exec(snippet)) !== null) {
    const d = parseInt(m[1], 10);
    const mo = MONTH_MAP[normalizeForMatch(m[2])];
    const y = parseInt(m[3], 10);
    if (d >= 1 && d <= 31 && mo && y >= 1990 && y <= 2060) {
      dates.push(`${m[3]}-${mo}-${m[1].padStart(2, '0')}`);
    }
  }

  return dates;
}

function formatIsoToBr(iso?: string): string {
  if (!iso || iso.toLowerCase() === 'indeterminado') return 'Indeterminado';
  const parts = iso.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return iso;
}

// =========================================================================
// 3. EXTRATOR CONTEXTUAL DE VALORES MONETÁRIOS
// =========================================================================

function parseBrazilianCurrency(raw: string): number | null {
  const cleaned = raw.trim().replace(/[.,;:\s]+$/, '').replace(/\s+/g, '');
  if (!cleaned) return null;

  let normalized = cleaned;
  if (cleaned.includes(',')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '');
  } else if ((cleaned.match(/\./g) || []).length > 1) {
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
  duracaoMeses: number,
  valorSectionText?: string
): { valorMensal?: number; valorTotal?: number } {
  const isRental = tipo === 'aluguel_residencial' || tipo === 'aluguel_comercial';

  // Se houver seção dedicada "5. VALOR:", priorizar o valor mensal diretamente dela!
  if (valorSectionText) {
    const secRegex = /R\$\s*([\d]{1,3}(?:[.\s]\d{3})+(?:,\d{1,2})?|[\d]+(?:,\d{1,2})?)/gi;
    let bestInSection: { val: number; score: number } | null = null;
    let sm: RegExpExecArray | null;
    while ((sm = secRegex.exec(valorSectionText)) !== null) {
      const val = parseBrazilianCurrency(sm[1] || '');
      if (!val || val < 10) continue;
      const before = normalizeForMatch(valorSectionText.slice(Math.max(0, sm.index - 65), sm.index));
      const after = normalizeForMatch(valorSectionText.slice(sm.index + sm[0].length, Math.min(valorSectionText.length, sm.index + sm[0].length + 90)));

      let score = 50;
      if (/(?:proporcional|condominio|iptu|taxa|multa|caucao|desconto)/.test(before) || /^(?:\s*\([^)]*\))?\s*[-–—]?\s*(?:condominio|iptu|proporcional|locacao\s*\(\d+\s*dias\))/.test(after)) {
        score -= 100;
      }
      if (/^(?:\s*\([^)]*\))?\s*(?:por\s+mes|mensais|mensal|ao\s+mes|\/mes)/.test(after)) {
        score += 120;
      }
      if (sm.index < 35 && score > 0) {
        score += 40;
      }

      if (!bestInSection || score > bestInSection.score) {
        bestInSection = { val, score };
      }
    }

    if (bestInSection && bestInSection.score > 0) {
      const valorMensal = bestInSection.val;
      const valorTotal = duracaoMeses > 0 ? Math.round(valorMensal * duracaoMeses * 100) / 100 : undefined;
      return { valorMensal, valorTotal };
    }
  }

  // Fallback contextual no texto completo
  const candidates: MoneyCandidate[] = [];
  const moneyPatterns = [
    /R\$\s*([\d]{1,3}(?:[.\s]\d{3})+(?:,\d{1,2})?|[\d]+(?:,\d{1,2})?|[\d]+(?:\.\d{1,2})?)/gi,
    /(?:valor(?:\s+mensal)?(?:\s+do\s+aluguel)?|aluguel(?:\s+mensal)?|sal[áa]rio|remunera[çc][ãa]o|honor[áa]rios)\s*(?:de|ser[áa]\s+de|fixado\s+em|:)?\s*([\d]{1,3}(?:\.\d{3})+(?:,\d{2})?|[\d]+,\d{2})\s*(?:\([^)]*\)\s*)?reais/gi
  ];

  const seenIndices = new Set<number>();

  for (const regex of moneyPatterns) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(clean)) !== null) {
      const idx = m.index;
      if (Array.from(seenIndices).some(prev => Math.abs(prev - idx) < 15)) continue;
      const val = parseBrazilianCurrency(m[1] || '');
      if (!val || val < 10) continue;
      seenIndices.add(idx);

      const beforeNear = normalizeForMatch(clean.slice(Math.max(0, idx - 85), idx));
      const beforeWide = normalizeForMatch(clean.slice(Math.max(0, idx - 220), idx));
      const afterNear = normalizeForMatch(clean.slice(idx + m[0].length, Math.min(clean.length, idx + m[0].length + 120)));

      let monthlyScore = 0;
      let totalScore = 0;
      let isExcludedFromMonthly = false;

      const nonRentImmediate =
        /(?:caucao|deposito\s+caucao|garantia|seguro[\s-]?fianca|fianca|titulo\s+de\s+capitalizacao|condominio|taxa\s+condominial|iptu|taxa\s+de\s+(?:incendio|lixo|administracao|vistoria|pintura|manutencao|expediente|cadastro)|multa|penalidade|indenizacao|juros|mora|capital\s+social|valor\s+venal|valor\s+do\s+imovel|imovel\s+avaliado|desconto\s+(?:de|no\s+valor|por\s+pontualidade)|bonificacao\s+de|abatimento\s+de|proporcional)[^.\n]{0,55}$/;

      if (nonRentImmediate.test(beforeNear)) {
        monthlyScore -= 140;
        isExcludedFromMonthly = true;
      }

      if (/^(?:\s*\([^)]*\))?\s*[-–—]?\s*(?:a\s+titulo\s+de\s+|referente\s+a[o]?\s+|de\s+)?(?:caucao|garantia|condominio|iptu|multa|taxa|desconto|bonificacao|seguro|locacao\s*\(\d+\s*dias\))/.test(afterNear)) {
        monthlyScore -= 130;
        isExcludedFromMonthly = true;
      }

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

      if (/(?:valor\s+(?:mensal\s+)?do\s+aluguel|aluguel\s+mensal|aluguel\s+inicial|aluguel\s+(?:ajustado|convencionado|contratado|fixado|estipulado|combinado)|aluguel\s+(?:sera|e)\s+de|preco\s+(?:mensal\s+)?do\s+aluguel|valor\s+da\s+locacao(?:\s+mensal)?|aluguel\s+de|aluguel\s+no\s+valor\s+de|aluguel\s*:|\bvalor\s*:)[^.\n]{0,65}$/.test(beforeNear)) {
        monthlyScore += 150;
      } else if (/(?:valor\s+mensal|remuneracao\s+mensal|salario(?:\s+mensal|\s+base|\s+bruto)?|honorarios\s+mensais|mensalidade|parcela\s+mensal|contraprestacao\s+mensal|retribuicao\s+mensal|valor\s+dos\s+servicos)[^.\n]{0,65}$/.test(beforeNear)) {
        monthlyScore += 130;
      } else if (isRental && /(?:aluguel|locacao|locativo|clausula.*(?:aluguel|preco|valor|pagamento))/.test(beforeWide) && !isExcludedFromMonthly) {
        monthlyScore += 55;
      }

      if (/^(?:\s*\([^)]*\))?\s*(?:mensais|mensal|por\s+mes|ao\s+mes|\/\s*mes|a\s+titulo\s+de\s+aluguel|reais\s+mensais|reais\s+por\s+mes)/.test(afterNear)) {
        monthlyScore += 85;
      }

      candidates.push({ value: val, index: idx, monthlyScore, totalScore, isExcludedFromMonthly });
    }
  }

  if (candidates.length === 0) return { valorMensal: undefined, valorTotal: undefined };

  const sortedMonthly = [...candidates].sort((a, b) => (b.monthlyScore !== a.monthlyScore ? b.monthlyScore - a.monthlyScore : a.index - b.index));

  let valorMensal: number | undefined;
  const bestMonthly = sortedMonthly[0];
  if (bestMonthly && bestMonthly.monthlyScore > 0) {
    valorMensal = bestMonthly.value;
  } else {
    const nonExcluded = candidates.find(c => !c.isExcludedFromMonthly && c.totalScore < 80);
    valorMensal = nonExcluded ? nonExcluded.value : candidates[0]?.totalScore < 80 ? candidates[0].value : undefined;
  }

  const sortedTotal = [...candidates]
    .filter(c => c.totalScore > 0 && !c.isExcludedFromMonthly)
    .sort((a, b) => (b.totalScore !== a.totalScore ? b.totalScore - a.totalScore : b.value - a.value));

  let valorTotal: number | undefined;
  if (sortedTotal[0] && (!valorMensal || sortedTotal[0].value >= valorMensal)) {
    valorTotal = sortedTotal[0].value;
  }

  if (!valorMensal && valorTotal && duracaoMeses > 0) {
    valorMensal = Math.round((valorTotal / duracaoMeses) * 100) / 100;
  }
  if (valorMensal && !valorTotal && duracaoMeses > 0) {
    valorTotal = Math.round(valorMensal * duracaoMeses * 100) / 100;
  }

  return { valorMensal, valorTotal };
}

// =========================================================================
// 4. EXTRATOR REAL DE NOMES E PAPÉIS DAS PARTES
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
    if (regex.test(text)) return role;
  }
  return null;
}

function cleanExtractedName(raw: string): string {
  let name = raw
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—•*:;.,()[\]0-9ºª]+/, '')
    .trim();

  const leadingNoise = [
    /^(?:pelo\s+presente\s+instrumento[^,:\n]*[,:]\s*)/i,
    /^(?:de\s+um\s+lado[,:]?\s*)/i,
    /^(?:e\s*,?\s*de\s+outro\s+lado[,:]?\s*)/i,
    /^(?:e\s+como\s+|como\s+|na\s+qualidade\s+de\s+)/i,
    /^(?:qualifica[çc][ãa]o\s+d[oa]s?\s+|dados\s+d[oa]s?\s+|partes\s*:\s*)/i,
    /^(?:(?:o|a|os|as)\s+)?(?:locador(?:a|es|as)?|locat[áa]ri[oa]s?|inquilin[oa]s?|contratante[s]?|contratad[oa]s?|empregador(?:a)?|empregad[oa]|prestador(?:a)?|fiador(?:a|es|as)?|avalista)\s*(?:\([aoes\/]+\))?\s*[:\-–—]?\s*/i,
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

  const stopPatterns = [
    /\s*,\s*(?:brasileir[oa]|estrangeir[oa]|solteir[oa]|casad[oa]|divorciad[oa]|vi[úu]v[oa]|uni[ãa]o|maior|capaz|pessoa\s+jur[íi]dica|pessoa\s+f[íi]sica|sociedade|empresa|empres[áa]ri[oa]|inscrit[oa]|portador(?:a)?|detentor(?:a)?|residente|domiciliad[oa]|estabelecid[oa]|com\s+sede|sediad[oa]|nascid[oa]|doravante|adiante|neste\s+ato|representad[oa]|cpf|cnpj|rg|c\.?p\.?f|c\.?n\.?p\.?j|profiss[ãa]o|aut[ôo]nom[oa]|comerciante|engenheir[oa]|advogad[oa]|m[ée]dic[oa]|administrador)/i,
    /\s+(?:inscrit[oa]\s+no|portador(?:a)?\s+do|residente\s+e|com\s+sede\s+n|estabelecid[oa]\s+n|pessoa\s+jur[íi]dica|doravante\s+denominad|adiante\s+denominad|cpf\s*(?:\/mf)?\s*[:nº°]|cnpj\s*(?:\/mf)?\s*[:nº°])/i,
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

  // Corrigir typo comum em PDFs como "LTDAS." -> "LTDA."
  name = name.replace(/\bLTDAS\.?$/i, 'LTDA.');

  // Limpar pontuação final preservando S.A. / LTDA.
  name = name.replace(/[\s,;:–—\-(]+$/, '').trim();
  if (name.endsWith('.') && !/\b(?:S\.A\.|LTDA\.|CIA\.|ME\.|EPP\.)$/i.test(name)) {
    name = name.replace(/\.+$/, '').trim();
  }

  if (name.length < 3 || name.length > 120) return '';
  if (/^\d[\d.\-\/\s]+$/.test(name)) return '';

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
  if (tipo === 'aluguel_residencial' || tipo === 'aluguel_comercial') return ['locador', 'locatario'];
  if (tipo === 'trabalho_clt' || tipo === 'temporario') return ['empregador', 'empregado'];
  if (tipo === 'trabalho_pj') return ['contratante', 'prestador'];
  return ['contratante', 'contratada'];
}

function parsePartiesInBlock(
  block: string,
  role: PartyRole,
  addParty: (nomeRaw: string, doc: string, role: PartyRole, email?: string) => void,
  onRepFound: (repDoc: string, repName: string) => void
) {
  const docsInBlock: { doc: string; index: number; rawLength: number }[] = [];
  const docRegex = new RegExp(`(${CNPJ_REGEX_STR}|${CPF_REGEX_STR})`, 'g');
  let dm: RegExpExecArray | null;
  while ((dm = docRegex.exec(block)) !== null) {
    docsInBlock.push({
      doc: normalizeDoc(dm[1]),
      index: dm.index,
      rawLength: dm[1].length
    });
  }

  const emailMatch = block.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);

  if (docsInBlock.length <= 1) {
    addParty(block.slice(0, 220), docsInBlock[0]?.doc || '', role, emailMatch?.[0]);
    return;
  }

  let cursor = 0;
  for (let dIdx = 0; dIdx < docsInBlock.length; dIdx++) {
    const docInfo = docsInBlock[dIdx];
    const seg = block.slice(cursor, docInfo.index);

    if (dIdx > 0 && /(?:representad[oa]\s+(?:neste\s+ato\s+)?por|por\s+seu\s+(?:s[óo]cio|diretor|procurador|administrador))/i.test(seg)) {
      const repMatch = seg.match(/(?:representad[oa]\s+(?:neste\s+ato\s+)?por|s[óo]cio|diretor|procurador|administrador)[^A-ZÀ-Ú]*([A-ZÀ-Ú][^\n,;]{3,80})/i);
      const repName = repMatch ? cleanExtractedName(repMatch[1]) : '';
      onRepFound(docInfo.doc, repName);
      cursor = docInfo.index + docInfo.rawLength;
      continue;
    }

    let rawName = seg;
    if (dIdx > 0) {
      // Isola o segundo nome (ex: ", casado, e DAMARYS SILVA DA NOBREGA, portadora do CPF...")
      const afterConj = seg.split(/(?:\n|;\s*|,\s+e\s+|\be\s+(?=[A-ZÀ-Ú]{2,}))/);
      rawName = afterConj[afterConj.length - 1] || seg;
    }

    const segEmail = block
      .slice(cursor, Math.min(block.length, docInfo.index + 120))
      .match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0];

    addParty(rawName, docInfo.doc, role, segEmail);
    cursor = docInfo.index + docInfo.rawLength;
  }
}

function extractPartiesFromText(
  clean: string,
  tipo: ContractType,
  summarySections: Map<string, { def: TopicDefinition; content: string }>
): ContractParty[] {
  const parties: ContractParty[] = [];
  const seenRepresentativeDocs = new Set<string>();
  const brokerDocs = new Set<string>();
  const [defaultRole1, defaultRole2] = getDefaultRolesForType(tipo);

  // Coletar CNPJs/CPFs de corretagem/imobiliária para NÃO confundir com Locatário/Contratada
  const corretagemSection = summarySections.get('corretagem')?.content;
  if (corretagemSection) {
    const bMatches = corretagemSection.match(DOC_REGEX_GLOBAL) || [];
    bMatches.forEach(d => brokerDocs.add(normalizeDoc(d)));
  }

  const addPartyIfNew = (nomeRaw: string, documento: string, role: PartyRole, email?: string) => {
    const nome = cleanExtractedName(nomeRaw);
    const cleanDoc = normalizeDoc(documento.trim());

    if (cleanDoc && brokerDocs.has(cleanDoc)) return;
    if (!nome && !cleanDoc) return;

    const normName = normalizeForMatch(nome);
    const existing = parties.find(p => {
      if (cleanDoc && p.documento && p.documento === cleanDoc) return true;
      if (normName && normalizeForMatch(p.nome) === normName) return true;
      return false;
    });

    if (existing) {
      if ((!existing.nome || existing.nome.startsWith('Parte ')) && nome) existing.nome = nome;
      if (!existing.documento && cleanDoc) existing.documento = cleanDoc;
      if (!existing.email && email) existing.email = email;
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

  const attachRepToLast = (repDoc: string, repName: string) => {
    seenRepresentativeDocs.add(repDoc);
    const lastParty = parties[parties.length - 1];
    if (lastParty && repName && !lastParty.representanteLegal) {
      lastParty.representanteLegal = repName;
    }
  };

  // --- ESTRATÉGIA 0 (PRIORIDADE MÁXIMA): Seções estruturadas do Quadro Resumo ---
  const summaryPartyKeys: { key: string; role: PartyRole }[] = [
    { key: 'locador', role: 'locador' },
    { key: 'locatario', role: 'locatario' },
    { key: 'fiador', role: 'fiador' },
    { key: 'contratante', role: 'contratante' },
    { key: 'contratada', role: 'contratada' },
    { key: 'empregador', role: 'empregador' },
    { key: 'empregado', role: 'empregado' }
  ];

  for (const { key, role } of summaryPartyKeys) {
    const sec = summarySections.get(key);
    if (sec && sec.content) {
      parsePartiesInBlock(sec.content, role, addPartyIfNew, attachRepToLast);
    }
  }

  // --- ESTRATÉGIA 1 & 2: Preâmbulo em texto corrido (caso não haja Quadro Resumo completo) ---
  if (parties.length < 2) {
    const clauseStartMatch = clean.match(/\n\s*(?:cl[áa]usula\s+(?:primeira|1[ªº.]?)|1\s*[\.\-–]\s*do\s+objeto|do\s+objeto\s*\n|1\.1\s+objeto)/i);
    const preamble = clauseStartMatch && clauseStartMatch.index && clauseStartMatch.index > 150
      ? clean.slice(0, Math.min(clauseStartMatch.index + 80, 6500))
      : clean.slice(0, Math.min(clean.length, 4500));

    // Remover eventual trecho de corretagem do preâmbulo
    const preambleNoBroker = preamble.replace(/(?:^|\n)\s*(?:\d{1,2}\s*[.\-–—)]\s*)?corretagem[\s\S]*?(?=\n\s*\d{1,2}\s*[.\-–—)]|$)/gi, '\n');

    const docGlobalRegex = new RegExp(`(${CNPJ_REGEX_STR}|${CPF_REGEX_STR})`, 'g');
    const allPreambleDocs: { doc: string; index: number; rawLength: number }[] = [];
    let dg: RegExpExecArray | null;
    while ((dg = docGlobalRegex.exec(preambleNoBroker)) !== null) {
      allPreambleDocs.push({
        doc: normalizeDoc(dg[1]),
        index: dg.index,
        rawLength: dg[1].length
      });
    }

    for (let i = 0; i < allPreambleDocs.length; i++) {
      const { doc, index, rawLength } = allPreambleDocs[i];
      if (parties.some(p => p.documento === doc) || seenRepresentativeDocs.has(doc) || brokerDocs.has(doc)) continue;

      const prevEnd = i > 0 ? allPreambleDocs[i - 1].index + allPreambleDocs[i - 1].rawLength : 0;
      const beforeSlice = preambleNoBroker.slice(Math.max(prevEnd, index - 280), index);
      const afterSlice = preambleNoBroker.slice(index + rawLength, Math.min(preambleNoBroker.length, index + rawLength + 260));

      // Ignorar imobiliária/corretora/PIX
      if (/(?:imobili[áa]ria|corretor(?:a)?|corretagem|\bpix\b|creci)/i.test(beforeSlice)) {
        brokerDocs.add(doc);
        continue;
      }

      if (doc.length === 14 && /(?:representad[oa]\s+(?:neste\s+ato\s+)?por|neste\s+ato\s+representad[oa]|s[óo]cio[- ]administrador|procurador(?:a)?)/i.test(beforeSlice)) {
        const repMatch = beforeSlice.match(/(?:representad[oa]\s+(?:neste\s+ato\s+)?por|s[óo]cio[- ]administrador|procurador(?:a)?)\s*(?:sr\.?a?\.?\s*)?([A-ZÀ-Ú][^\n,;]{3,80})/i);
        attachRepToLast(doc, repMatch ? cleanExtractedName(repMatch[1]) : '');
        continue;
      }

      const doravanteMatch = afterSlice.match(/(?:doravante|adiante|simplesmente)\s+(?:denominad[oa]s?|chamad[oa]s?|designad[oa]s?)[^.\n;]{0,60}/i);
      let role: PartyRole | null = doravanteMatch ? detectRoleFromText(doravanteMatch[0]) : null;
      if (!role) role = detectRoleFromText(beforeSlice);
      if (!role) role = parties.length === 0 ? defaultRole1 : defaultRole2;

      const segments = beforeSlice.split(/(?:\n\s*\n|;\s*|\.\s+(?=[A-ZÀ-Ú]))/);
      const candidateSegment = segments[segments.length - 1] || beforeSlice;

      const nameMatch = candidateSegment.match(/(?:^|\n|,\s+e\s+|\be\s+)([A-ZÀ-Ú][A-Za-zÀ-ÿ0-9&.\-\s]{2,110}?)(?=\s*,\s*(?:brasileir|estrangeir|solteir|casad|divorciad|vi[úu]v|pessoa\s+jur|empresa|sociedade|inscrit|portador|residente|estabelecid|com\s+sede|cpf|cnpj|rg)|\s+(?:inscrit|portador|pessoa\s+jur|cpf|cnpj)|\s*\(|$)/i);
      const extractedName = nameMatch ? nameMatch[1] : candidateSegment;

      const emailMatch = afterSlice.slice(0, 140).match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      addPartyIfNew(extractedName, doc, role, emailMatch?.[0]);
    }
  }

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
// 5. MONTAGEM DOS PRINCIPAIS TÓPICOS SEPARADOS (QUADRO RESUMO INTELIGENTE)
// =========================================================================

function buildPrincipalTopics(
  tipo: ContractType,
  summarySections: Map<string, { def: TopicDefinition; content: string }>,
  partes: ContractParty[],
  valores: ContractValue,
  prazos: ContractDeadline,
  dataContrato: string
): ContractTopic[] {
  const topics: ContractTopic[] = [];
  const addedKeys = new Set<string>();

  const pushTopic = (chave: string, titulo: string, conteudo: string, categoria: ContractTopic['categoria']) => {
    const cleanContent = conteudo.replace(/\s+/g, ' ').trim();
    if (!cleanContent || addedKeys.has(chave)) return;
    addedKeys.add(chave);
    topics.push({ chave, titulo, conteudo: cleanContent, categoria });
  };

  const formatMoney = (val?: number) =>
    val !== undefined
      ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)
      : '';

  const isRental = tipo === 'aluguel_residencial' || tipo === 'aluguel_comercial';

  // 1. Partes principais sempre no topo, separadas por papel
  const roleGroups: { role: PartyRole; chave: string; titulo: string }[] = isRental
    ? [
        { role: 'locador', chave: 'locador', titulo: 'Locador' },
        { role: 'locatario', chave: 'locatario', titulo: 'Locatário(s)' },
        { role: 'fiador', chave: 'fiador', titulo: 'Fiador(es)' }
      ]
    : [
        { role: 'contratante', chave: 'contratante', titulo: 'Contratante' },
        { role: 'empregador', chave: 'empregador', titulo: 'Empregador' },
        { role: 'contratada', chave: 'contratada', titulo: 'Contratada' },
        { role: 'prestador', chave: 'prestador', titulo: 'Prestador' },
        { role: 'empregado', chave: 'empregado', titulo: 'Empregado' }
      ];

  for (const grp of roleGroups) {
    const matched = partes.filter(p => p.tipoPapel === grp.role);
    if (matched.length > 0) {
      const formatted = matched
        .map(p => `${p.nome}${p.documento ? ` (${p.documento})` : ''}${p.representanteLegal ? ` — Rep.: ${p.representanteLegal}` : ''}`)
        .join(' | ');
      pushTopic(grp.chave, grp.titulo, formatted, 'partes');
    } else {
      const sec = summarySections.get(grp.chave);
      if (sec) pushTopic(grp.chave, grp.titulo, sec.content, 'partes');
    }
  }

  // 2. Objeto / Imóvel
  const objSec = summarySections.get('objeto');
  if (objSec) {
    pushTopic('objeto', isRental ? 'Objeto / Imóvel Locado' : 'Objeto do Contrato', objSec.content, 'imovel');
  }

  // 3. Prazo de Locação / Vigência
  const prazoSec = summarySections.get('prazo_locacao');
  const vigenciaDetail = prazos.prazoDeterminado
    ? `${prazos.duracaoMeses || ''} meses • Início: ${formatIsoToBr(prazos.dataInicio)} • Término: ${formatIsoToBr(prazos.dataValidade)}`
    : `Prazo indeterminado • Início: ${formatIsoToBr(prazos.dataInicio)}`;
  if (prazoSec) {
    pushTopic(
      'prazo_locacao',
      isRental ? 'Prazo de Locação' : 'Prazo / Vigência',
      `${prazoSec.content} (${vigenciaDetail})`,
      'prazos'
    );
  } else {
    pushTopic('prazo_locacao', isRental ? 'Prazo de Locação' : 'Prazo / Vigência', vigenciaDetail, 'prazos');
  }

  // 4. Valor do Aluguel / Valor Mensal
  const valorSec = summarySections.get('valor');
  if (valorSec) {
    const prefix = valores.valorMensal ? `${formatMoney(valores.valorMensal)}/mês — ` : '';
    pushTopic('valor', isRental ? 'Valor do Aluguel' : 'Valor Mensal', `${prefix}${valorSec.content}`, 'financeiro');
  } else if (valores.valorMensal || valores.valorTotal) {
    const parts: string[] = [];
    if (valores.valorMensal) parts.push(`${formatMoney(valores.valorMensal)}/mês`);
    if (valores.valorTotal) parts.push(`Total estimado: ${formatMoney(valores.valorTotal)}`);
    pushTopic('valor', isRental ? 'Valor do Aluguel' : 'Valor Contratual', parts.join(' • '), 'financeiro');
  }

  // 5. Data de Posse / Entrega
  const posseSec = summarySections.get('data_posse');
  if (posseSec) {
    pushTopic('data_posse', 'Data de Posse', posseSec.content, 'prazos');
  }

  // 6. Data de Pagamento
  const pagSec = summarySections.get('data_pagamento');
  if (pagSec) {
    pushTopic('data_pagamento', 'Data de Pagamento', pagSec.content, 'financeiro');
  } else {
    pushTopic(
      'data_pagamento',
      'Data de Pagamento',
      `Dia ${valores.diaVencimento || 10} de cada mês • ${valores.formaPagamento || 'Depósito / Transferência'}`,
      'financeiro'
    );
  }

  // 7. Reajuste
  const reajSec = summarySections.get('reajuste');
  if (reajSec) {
    pushTopic('reajuste', 'Reajuste', reajSec.content, 'financeiro');
  } else {
    pushTopic('reajuste', 'Reajuste', valores.indiceReajuste || 'Sem reajuste estipulado', 'financeiro');
  }

  // 8. Modalidade de Garantia
  const garSec = summarySections.get('garantia');
  if (garSec) {
    pushTopic('garantia', 'Modalidade de Garantia', garSec.content, 'juridico');
  } else if (valores.garantiaTipo) {
    pushTopic('garantia', 'Modalidade de Garantia', valores.garantiaTipo.replace(/_/g, ' '), 'juridico');
  }

  // 9. Corretagem / Imobiliária (se houver)
  const corrSec = summarySections.get('corretagem');
  if (corrSec) {
    pushTopic('corretagem', 'Corretagem / Imobiliária', corrSec.content, 'financeiro');
  }

  // 10. Foro, Anexos e Local/Data de Assinatura
  const foroSec = summarySections.get('foro');
  if (foroSec) pushTopic('foro', 'Foro', foroSec.content, 'juridico');

  const anexoSec = summarySections.get('anexo');
  if (anexoSec) pushTopic('anexo', 'Anexos', anexoSec.content, 'juridico');

  const assSec = summarySections.get('assinatura');
  if (assSec) {
    pushTopic('assinatura', 'Local e Data de Assinatura', assSec.content, 'juridico');
  } else if (dataContrato) {
    pushTopic('assinatura', 'Data de Assinatura', formatIsoToBr(dataContrato), 'juridico');
  }

  return topics;
}

// =========================================================================
// 6. EXTRATOR DE ASSINANTES LEGAIS E TESTEMUNHAS
// =========================================================================

function extractSignersAndWitnesses(
  clean: string,
  partes: ContractParty[],
  dataContrato: string
): ContractSigner[] {
  const assinantes: ContractSigner[] = [];
  const lower = normalizeForMatch(clean);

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

  for (let i = 0; i < partes.length; i++) {
    const p = partes[i];
    assinantes.push({
      id: `sig-${i + 1}`,
      nome: p.representanteLegal || p.nome,
      documento: p.documento || 'Não informado',
      papel: p.representanteLegal
        ? `Representante Legal (${roleLabelMap[p.tipoPapel]})`
        : roleLabelMap[p.tipoPapel],
      tipo: 'assinante_legal',
      assinado: true,
      dataAssinatura: dataContrato
    });
  }

  const witIndex = lower.lastIndexOf('testemunha');
  if (witIndex !== -1) {
    const witSection = clean.slice(witIndex);
    const witLines = witSection.split('\n').map(l => l.trim()).filter(Boolean);
    const extractedWitnesses: { nome: string; doc: string }[] = [];

    for (let i = 0; i < witLines.length; i++) {
      const line = witLines[i];
      if (/^testemunhas?\s*:?$/i.test(line)) continue;
      if (/^[_.\-\s]+$/.test(line)) continue;
      if (/^(?:cpf|rg)\b/i.test(line)) continue;

      const docInLine = line.match(new RegExp(`(${CPF_REGEX_STR})`))?.[1];
      const nextLine = witLines[i + 1] || '';
      const docInNext = nextLine.match(new RegExp(`(${CPF_REGEX_STR})`))?.[1];

      const cleanedWitName = cleanExtractedName(line);
      if (cleanedWitName && cleanedWitName.split(' ').length >= 2) {
        extractedWitnesses.push({
          nome: cleanedWitName,
          doc: normalizeDoc(docInLine || docInNext || 'CPF Pendente')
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
      const cpfsInWit = (witSection.match(new RegExp(CPF_REGEX_STR, 'g')) || []).map(normalizeDoc);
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

export function extractContractFromText(rawText: string, fileName?: string): Partial<Contract> {
  const clean = stripHeadersAndFooters(rawText);
  const norm = normalizeForMatch(clean);

  // 1. Extrair seções estruturadas do Quadro Resumo (se presentes)
  const summarySections = extractRawSectionsFromSummary(clean);

  // 2. Detectar Tipo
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

  // 3. Extrair Duração (priorizando seção "PRAZO DE LOCAÇÃO")
  const prazoSource = summarySections.get('prazo_locacao')?.content || clean;
  const normPrazo = normalizeForMatch(prazoSource);
  let duracaoMeses = 12;
  const mesesMatch = normPrazo.match(/(?:prazo\s+(?:de|da\s+locacao\s+e\s+de|inicial\s+de)|vigencia\s+de|duracao\s+de)?\s*(\d{1,3})\s*(?:\([^)]*\)\s*)?(meses|mes)\b/i);
  if (mesesMatch) {
    const parsed = parseInt(mesesMatch[1], 10);
    if (parsed > 0 && parsed <= 240) duracaoMeses = parsed;
  } else {
    const anosMatch = normPrazo.match(/(?:prazo\s+de|vigencia\s+de|duracao\s+de)\s*(\d{1,2})\s*(?:\([^)]*\)\s*)?(?:anos?)\b/i);
    if (anosMatch) duracaoMeses = parseInt(anosMatch[1], 10) * 12;
  }

  // 4. Extrair Datas Contextuais (Assinatura, Início/Posse e Término)
  const allDates = extractDatesFromSnippet(clean);
  const assinaturaDates = extractDatesFromSnippet(summarySections.get('assinatura')?.content || '');
  const posseDates = extractDatesFromSnippet(summarySections.get('data_posse')?.content || '');

  // Procurar "com início em <DATA> e término em <DATA>" no corpo do contrato
  const vigenciaRangeMatch = clean.match(/in[íi]cio\s+em\s+([\s\S]{6,40}?)\s+e\s+t[ée]rmino\s+em\s+([\s\S]{6,40}?)(?:[.,;(\n]|$)/i);
  const inicioClauseDates = vigenciaRangeMatch ? extractDatesFromSnippet(vigenciaRangeMatch[1]) : [];
  const terminoClauseDates = vigenciaRangeMatch ? extractDatesFromSnippet(vigenciaRangeMatch[2]) : [];

  const dataContrato: string =
    assinaturaDates[0] ||
    posseDates[0] ||
    inicioClauseDates[0] ||
    allDates[0] ||
    new Date().toISOString().split('T')[0];

  const dataInicio: string =
    inicioClauseDates[0] ||
    posseDates[0] ||
    dataContrato;

  let validade = 'Indeterminado';
  if (terminoClauseDates[0]) {
    validade = terminoClauseDates[0];
  } else if (allDates.length > 1) {
    const laterDates = allDates.filter(d => d > dataInicio).sort();
    if (laterDates.length > 0) {
      validade = laterDates[laterDates.length - 1];
    }
  }

  if (validade === 'Indeterminado' && duracaoMeses && dataInicio) {
    const d = new Date(dataInicio);
    if (!isNaN(d.getTime())) {
      d.setMonth(d.getMonth() + duracaoMeses);
      validade = d.toISOString().split('T')[0];
    }
  }

  // 5. Extrair Valores (priorizando seção "5. VALOR:" se existir)
  const { valorMensal, valorTotal } = extractMonetaryValues(
    clean,
    tipo,
    duracaoMeses,
    summarySections.get('valor')?.content
  );

  // 6. Detectar Reajuste (priorizando seção "8. REAJUSTE:")
  const reajusteText = normalizeForMatch(summarySections.get('reajuste')?.content || clean);
  let indiceReajuste: ContractValue['indiceReajuste'] = 'Sem reajuste';
  if ((reajusteText.includes('igp-m') || reajusteText.includes('igpm')) && reajusteText.includes('ipca')) {
    indiceReajuste = 'IGP-M'; // índice composto detalhado no tópico "Reajuste"
  } else if (reajusteText.includes('ipca')) {
    indiceReajuste = 'IPCA';
  } else if (reajusteText.includes('igp-m') || reajusteText.includes('igpm')) {
    indiceReajuste = 'IGP-M';
  } else if (reajusteText.includes('inpc')) {
    indiceReajuste = 'INPC';
  } else if (reajusteText.includes('fipe')) {
    indiceReajuste = 'FIPE';
  }

  // 7. Detectar Dia e Forma de Pagamento (priorizando seção "7. DATA DE PAGAMENTO:")
  const pagSectionText = summarySections.get('data_pagamento')?.content || '';
  const pagNorm = normalizeForMatch(pagSectionText || clean);

  let diaVencimento = 10;
  const vencMatch = pagNorm.match(/(?:todo\s+dia|ate\s+o\s+dia|vencimento\s+(?:no\s+)?dia|dia\s+de\s+vencimento\s*:?)\s*(\d{1,2})\b/i);
  if (vencMatch) {
    const dNum = parseInt(vencMatch[1], 10);
    if (dNum >= 1 && dNum <= 31) diaVencimento = dNum;
  }

  let formaPagamento = 'Depósito / Boleto Bancário mensal';
  if (pagNorm.includes('deposito') && pagNorm.includes('transferencia')) {
    formaPagamento = 'Depósito ou Transferência Bancária';
  } else if (pagNorm.includes('boleto')) {
    formaPagamento = 'Boleto Bancário mensal';
  } else if (pagNorm.includes('pix')) {
    formaPagamento = 'Transferência Pix';
  } else if (pagNorm.includes('deposito')) {
    formaPagamento = 'Depósito Bancário';
  }

  // 8. Detectar Garantia (priorizando seção "9. MODALIDADE DE GARANTIA:")
  const garNorm = normalizeForMatch(summarySections.get('garantia')?.content || clean);
  let garantiaTipo: ContractValue['garantiaTipo'] | undefined;
  if (garNorm.includes('seguro fianca') || garNorm.includes('seguro-fianca')) garantiaTipo = 'seguro_fianca';
  else if (garNorm.includes('caucao')) garantiaTipo = 'caucao';
  else if (garNorm.includes('fiador')) garantiaTipo = 'fiador';

  // 9. Prazos e Renovação
  const renovacaoAutomatica =
    norm.includes('renovacao automatica') ||
    norm.includes('renovara automaticamente') ||
    norm.includes('renova-se automaticamente') ||
    norm.includes('prorrogacao automatica');

  let diasAvisoPrevio = 30;
  const avisoMatch =
    norm.match(/aviso\s+previo\s+(?:de\s+)?(\d+)\s+dias/i) ||
    norm.match(/antecedencia\s+(?:minima\s+)?(?:de\s+)?(\d+)\s+dias/i);
  if (avisoMatch) diasAvisoPrevio = parseInt(avisoMatch[1], 10);

  // 10. Extrair Partes e Signatários
  const partes = extractPartiesFromText(clean, tipo, summarySections);
  const assinantes = extractSignersAndWitnesses(clean, partes, dataContrato);

  const prazos: ContractDeadline = {
    dataContrato,
    dataInicio,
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
    formaPagamento,
    indiceReajuste,
    diaVencimento,
    garantiaTipo
  };

  // 11. Montar Tópicos Principais Separados (Quadro Resumo)
  const topicos = buildPrincipalTopics(tipo, summarySections, partes, valores, prazos, dataContrato);

  // 12. Resumo executivo a partir do Objeto se existir
  const resumoObj = summarySections.get('objeto')?.content;
  const resumo = resumoObj
    ? resumoObj.slice(0, 260)
    : `Contrato de ${tipo.replace(/_/g, ' ')} com ${partes.length} parte(s) qualificada(s).`;

  const anomalias = detectContractAnomalies(tipo, prazos, valores, partes, assinantes);
  const diasRestantes = calculateDaysRemaining(prazos.dataValidade);

  let status: Contract['status'] = 'vigente';
  if (diasRestantes !== undefined) {
    if (diasRestantes < 0) status = 'vencido';
    else if (diasRestantes <= 30) status = 'proximo_vencimento';
  }

  const tituloFormatado = fileName
    ? fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ').replace(/\s{2,}/g, ' ').trim()
    : `Contrato de ${tipo.replace(/_/g, ' ').toUpperCase()}`;

  return {
    titulo: tituloFormatado,
    tipo,
    status,
    resumo,
    dataContrato,
    validade: prazos.dataValidade || 'Indeterminado',
    valores,
    prazos,
    partes,
    assinantesETestemunhas: assinantes,
    topicos,
    anomalias,
    diasParaVencer: diasRestantes,
    textoOriginal: clean.slice(0, 15000)
  };
}
