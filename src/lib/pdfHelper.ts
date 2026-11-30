import PDFParser from 'pdf2json';

export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  return new Promise((resolve) => {
    try {
      const pdfParser = new (PDFParser as any)(null, 1);

      pdfParser.on('pdfParser_dataReady', () => {
        try {
          const rawText = pdfParser.getRawTextContent();
          if (rawText && rawText.trim().length > 0) {
            resolve(rawText);
            return;
          }
        } catch (e) {
          // ignore
        }
        resolve(fallbackPdfExtract(buffer));
      });

      pdfParser.on('pdfParser_dataError', (err: any) => {
        console.warn('pdf2json error, using fallback:', err);
        resolve(fallbackPdfExtract(buffer));
      });

      pdfParser.parseBuffer(buffer);
    } catch (err) {
      console.warn('Falha na inicialização do pdf2json, usando fallback:', err);
      resolve(fallbackPdfExtract(buffer));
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
    // Segundo fallback para strings legíveis
    return buffer.toString('utf-8').replace(/[^\x20-\x7E\n\r\tÀ-ÿ]/g, ' ');
  } catch {
    return buffer.toString('utf-8');
  }
}
