import { Company, normalizeCnpjDigits } from '@/types/company';
import { Contract } from '@/types/contract';

export interface CompanyMatchResult {
  company: Company;
  confidence: 'alta' | 'media' | 'baixa';
  reason: string;
}

function normalizeText(value: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractAllCnpjsFromText(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/g) || [];
  const unique = new Set<string>();
  for (const m of matches) {
    const digits = normalizeCnpjDigits(m);
    if (digits.length === 14) {
      unique.add(digits);
    }
  }
  return Array.from(unique);
}

/**
 * Prevê automaticamente para qual Empresa / Filial cadastrada o contrato se refere,
 * cruzando CNPJs das partes, CNPJs no texto integral, Razão Social / Nome Fantasia e Endereço.
 */
export function matchCompanyForContract(
  extracted: Partial<Contract>,
  companies: Company[]
): CompanyMatchResult | null {
  const activeCompanies = companies.filter(c => c.status === 'ativo');
  if (activeCompanies.length === 0) return null;

  const partyCnpjs = new Set<string>();
  const partyNamesNormalized: string[] = [];

  for (const parte of extracted.partes || []) {
    const digits = normalizeCnpjDigits(parte.documento || '');
    if (digits.length === 14) {
      partyCnpjs.add(digits);
    }
    if (parte.nome) {
      partyNamesNormalized.push(normalizeText(parte.nome));
    }
  }

  const rawText = `${extracted.titulo || ''}\n${extracted.resumo || ''}\n${extracted.textoOriginal || ''}`;
  const textCnpjs = new Set<string>(extractAllCnpjsFromText(rawText));
  const normalizedRawText = normalizeText(rawText);

  // 1. Prioridade máxima: CNPJ exato em uma das partes extraídas
  for (const company of activeCompanies) {
    const compDigits = normalizeCnpjDigits(company.cnpj);
    if (compDigits.length === 14 && partyCnpjs.has(compDigits)) {
      return {
        company,
        confidence: 'alta',
        reason: `CNPJ ${company.cnpj} identificado nas partes do contrato`
      };
    }
  }

  // 2. Prioridade alta: CNPJ exato encontrado no texto do contrato
  for (const company of activeCompanies) {
    const compDigits = normalizeCnpjDigits(company.cnpj);
    if (compDigits.length === 14 && textCnpjs.has(compDigits)) {
      return {
        company,
        confidence: 'alta',
        reason: `CNPJ ${company.cnpj} localizado no texto do instrumento`
      };
    }
  }

  // 3. Prioridade média: Razão Social ou Nome Fantasia nas partes ou texto
  for (const company of activeCompanies) {
    const razaoNorm = normalizeText(company.razaoSocial);
    const fantasiaNorm = company.nomeFantasia ? normalizeText(company.nomeFantasia) : '';

    if (razaoNorm.length >= 6) {
      if (partyNamesNormalized.some(n => n.includes(razaoNorm) || razaoNorm.includes(n))) {
        return {
          company,
          confidence: 'media',
          reason: `Razão Social "${company.razaoSocial}" identificada nas partes`
        };
      }
      if (normalizedRawText.includes(razaoNorm)) {
        return {
          company,
          confidence: 'media',
          reason: `Razão Social "${company.razaoSocial}" localizada no texto`
        };
      }
    }

    if (fantasiaNorm.length >= 5) {
      if (partyNamesNormalized.some(n => n.includes(fantasiaNorm)) || normalizedRawText.includes(fantasiaNorm)) {
        return {
          company,
          confidence: 'media',
          reason: `Nome Fantasia "${company.nomeFantasia}" identificado no contrato`
        };
      }
    }
  }

  // 4. Prioridade baixa: Trecho significativo do endereço da filial presente no texto
  for (const company of activeCompanies) {
    const addrNorm = normalizeText(company.endereco);
    const tokens = addrNorm.split(' ').filter(t => t.length >= 4);
    if (tokens.length >= 3) {
      const matchedTokens = tokens.filter(t => normalizedRawText.includes(t));
      if (matchedTokens.length >= Math.min(4, tokens.length)) {
        return {
          company,
          confidence: 'baixa',
          reason: `Endereço da unidade compatível com o contrato`
        };
      }
    }
  }

  return null;
}
