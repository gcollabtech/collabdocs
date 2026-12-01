import PDFParser from 'pdf2json';

function cleanPdfText(text: string): string {
  return text
    .replace(/-{5,}Page\s*\(\d+\)\s*Break-{5,}/gi, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Reconstrói o texto de cada página do PDF ordenando rigorosamente de cima para baixo (y crescente)
 * e da esquerda para a direita (x crescente).
 * Isso corrige PDFs (ex: ZapSign / Word) cujo stream interno vem invertido (de baixo para cima)
 * no getRawTextContent() do pdf2json.
 */
function extractOrderedTextFromPages(pdfData: any): string {
  if (!pdfData || !Array.isArray(pdfData.Pages)) return '';

  const pagesOutput: string[] = [];

  for (const page of pdfData.Pages) {
    if (!Array.isArray(page.Texts) || page.Texts.length === 0) continue;

    interface TextRun {
      x: number;
      y: number;
      text: string;
    }

    const runs: TextRun[] = [];
    for (const item of page.Texts) {
      const x = typeof item.x === 'number' ? item.x : 0;
      const y = typeof item.y === 'number' ? item.y : 0;
      const rawStr = (item.R || [])
        .map((r: any) => {
          try {
            return decodeURIComponent(r.T || '');
          } catch {
            return r.T || '';
          }
        })
        .join('');

      if (rawStr.length > 0) {
        runs.push({ x, y, text: rawStr });
      }
    }

    if (runs.length === 0) continue;

    // Agrupar em linhas com tolerância vertical (y dentro de 0.35 unidades)
    runs.sort((a, b) => a.y - b.y || a.x - b.x);

    const lines: { y: number; items: TextRun[] }[] = [];
    for (const run of runs) {
      const existingLine = lines.find(l => Math.abs(l.y - run.y) <= 0.35);
      if (existingLine) {
        existingLine.items.push(run);
      } else {
        lines.push({ y: run.y, items: [run] });
      }
    }

    // Ordenar linhas de cima para baixo e itens dentro de cada linha da esquerda para direita
    lines.sort((a, b) => a.y - b.y);

    const pageLines: string[] = [];
    for (const line of lines) {
      line.items.sort((a, b) => a.x - b.x);

      // Juntar runs da linha respeitando espaçamento horizontal (evita quebrar palavras como "LOCATÁRI OS" ou "042.222.243 -75")
      let builtLine = '';
      for (let i = 0; i < line.items.length; i++) {
        const curr = line.items[i];
        if (i === 0) {
          builtLine = curr.text;
        } else {
          const prev = line.items[i - 1];
          const prevEstimatedEnd = prev.x + prev.text.length * 0.38;
          const gap = curr.x - prevEstimatedEnd;

          const needsSpace =
            !builtLine.endsWith(' ') &&
            !curr.text.startsWith(' ') &&
            !/^[,.;:)\-\/]$/.test(curr.text) &&
            !builtLine.endsWith('-') &&
            gap > 0.25;

          builtLine += (needsSpace ? ' ' : '') + curr.text;
        }
      }

      const trimmed = builtLine.replace(/\s+/g, ' ').trim();
      if (trimmed) {
        pageLines.push(trimmed);
      }
    }

    if (pageLines.length > 0) {
      pagesOutput.push(pageLines.join('\n'));
    }
  }

  return pagesOutput.join('\n\n');
}

export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  return new Promise((resolve) => {
    try {
      const pdfParser = new (PDFParser as any)(null, 1);

      pdfParser.on('pdfParser_dataReady', (pdfData: any) => {
        try {
          // 1. Priorizar extração ordenada por coordenadas (topo -> rodapé, esquerda -> direita)
          const orderedText = extractOrderedTextFromPages(pdfData);
          if (orderedText && orderedText.trim().length > 20) {
            resolve(cleanPdfText(orderedText));
            return;
          }

          // 2. Backup via getRawTextContent caso coordenadas não estejam disponíveis
          const rawText = pdfParser.getRawTextContent();
          if (rawText && rawText.trim().length > 20) {
            resolve(cleanPdfText(rawText));
            return;
          }
        } catch {
          // fallback abaixo
        }
        resolve(cleanPdfText(fallbackPdfExtract(buffer)));
      });

      pdfParser.on('pdfParser_dataError', (err: any) => {
        console.warn('pdf2json error, using fallback:', err);
        resolve(cleanPdfText(fallbackPdfExtract(buffer)));
      });

      pdfParser.parseBuffer(buffer);
    } catch (err) {
      console.warn('Falha na inicialização do pdf2json, usando fallback:', err);
      resolve(cleanPdfText(fallbackPdfExtract(buffer)));
    }
  });
}

function fallbackPdfExtract(buffer: Buffer): string {
  try {
    const raw = buffer.toString('latin1');
    const matches = raw.match(/\(([^()]{3,})\)/g) || [];
    const extracted = matches.map(m => m.slice(1, -1)).join(' ');
    if (extracted && extracted.trim().length > 20) {
      return extracted;
    }
    return buffer.toString('utf-8').replace(/[^\x20-\x7E\n\r\tÀ-ÿ]/g, ' ');
  } catch {
    return buffer.toString('utf-8');
  }
}
