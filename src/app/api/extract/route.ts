import { NextRequest, NextResponse } from 'next/server';
import { extractContractFromText } from '@/lib/contractExtractor';
import { extractTextFromPdf } from '@/lib/pdfHelper';
import { getAllCompanies } from '@/lib/db/companyRepo';
import { matchCompanyForContract } from '@/lib/companyMatcher';
import { getCompanyDisplayName } from '@/types/company';
import mammoth from 'mammoth';

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';

    let textContent = '';
    let fileName = 'contrato_sem_nome.txt';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;

      if (!file) {
        return NextResponse.json({ error: 'Nenhum arquivo enviado.' }, { status: 400 });
      }

      fileName = file.name || 'arquivo_desconhecido.txt';
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (fileName.toLowerCase().endsWith('.pdf')) {
        textContent = await extractTextFromPdf(buffer);
      } else if (fileName.toLowerCase().endsWith('.docx')) {
        try {
          const docxResult = await mammoth.extractRawText({ buffer });
          textContent = docxResult.value;
        } catch (docxErr: any) {
          console.warn('Erro ao ler DOCX via mammoth:', docxErr);
          textContent = buffer.toString('utf-8');
        }
      } else {
        // Arquivo de texto puro (.txt, .md, etc.)
        textContent = buffer.toString('utf-8');
      }
    } else {
      // JSON body com campo text
      const body = await req.json();
      textContent = body.text || '';
      fileName = body.fileName || 'documento_digitado.txt';
    }

    if (!textContent || textContent.trim().length === 0) {
      return NextResponse.json(
        { error: 'Não foi possível extrair texto legível do arquivo enviado. Tente copiar e colar o texto ou usar um arquivo .txt/.docx.' },
        { status: 422 }
      );
    }

    // Processamento e extração inteligente dos itens variáveis
    const extractedData = extractContractFromText(textContent, fileName);

    // Previsão automática da Empresa / Filial cadastrada no banco
    try {
      const companies = await getAllCompanies();
      const match = matchCompanyForContract(extractedData, companies);
      if (match) {
        extractedData.companyId = match.company.id;
        extractedData.companyName = getCompanyDisplayName(match.company);
        extractedData.companyCnpj = match.company.cnpj;
        extractedData.companyMatchConfidence = match.confidence;
        extractedData.companyMatchReason = match.reason;
      }
    } catch (companyErr) {
      console.warn('Aviso ao cruzar contrato com empresas cadastradas:', companyErr);
    }

    return NextResponse.json({
      success: true,
      data: extractedData,
      meta: {
        fileName,
        charCount: textContent.length,
        preview: textContent.slice(0, 300)
      }
    });
  } catch (error: any) {
    console.error('Erro na API de extração:', error);
    return NextResponse.json(
      { error: 'Falha interna ao processar o arquivo.', details: error.message },
      { status: 500 }
    );
  }
}
