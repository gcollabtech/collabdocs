import PDFParser from 'pdf2json';

function cleanPdfText(text: string): string {
  return text
    .replace(/-{5,}Page\s*\(\d+\)\s*Break-{5,}/gi, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  return new Promise((resolve) => {
    try {
      const pdfParser = new (PDFParser as any)(null, 1);

      pdfParser.on('pdfParser_dataReady', (pdfData: any) => {
        try {
          const rawText = pdfParser.getRawTextContent();
          if (rawText && rawText.trim().length > 20) {
            resolve(cleanPdfText(rawText));
            return;
          }

          // Extração estruturada por páginas/runs caso getRawTextContent venha vazio
          if (pdfData && Array.isArray(pdfData.Pages)) {
            const pageTexts: string[] = [];
            for (const page of pdfData.Pages) {
              if (!Array.isArray(page.Texts)) continue;
              const line = page.Texts.map((t: any) =>
                (t.R || [])
                  .map((r: any) => {
                    try {
                      return decodeURIComponent(r.T || '');
                    } catch {
                      return r.T || '';
                    }
                  })
                  .join('')
              ).join(' ');
              if (line.trim()) pageTexts.push(line);
            }
            const joined = pageTexts.join('\n');
            if (joined.trim().length > 20) {
              resolve(cleanPdfText(joined));
              return;
            }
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
