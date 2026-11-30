export interface SampleContractText {
  id: string;
  name: string;
  type: string;
  description: string;
  content: string;
}

export const SAMPLE_CONTRACTS: SampleContractText[] = [
  {
    id: 'sample-aluguel-comercial',
    name: 'Locação Comercial - Edifício Faria Lima Plaza',
    type: 'Aluguel Comercial',
    description: 'Contrato comercial de 24 meses sem estipulação de testemunhas e reajuste.',
    content: `INSTRUMENTO PARTICULAR DE LOCAÇÃO COMERCIAL

Pelo presente instrumento particular, de um lado:
LOCADOR: IMOBILIÁRIA E PARTICIPAÇÕES FARIA LIMA LTDA, inscrita no CNPJ sob o nº 18.234.567/0001-89, com sede na Av. Brigadeiro Faria Lima, 3400, São Paulo/SP.
LOCATÁRIO: INOVAPREV TECNOLOGIA E SERVIÇOS S.A., inscrita no CNPJ sob o nº 29.876.543/0001-21, com sede em São Paulo/SP.

CLÁUSULA PRIMEIRA - DO OBJETO E PRAZO
O presente contrato tem como objeto a locação do Conjunto Comercial 1201 do Edifício Faria Lima Plaza.
O prazo de locação é de 24 meses, iniciando-se em 01 de dezembro de 2024 e com término improrrogável em 01 de dezembro de 2026.

CLÁUSULA SEGUNDA - DOS VALORES E FORMA DE PAGAMENTO
O aluguel mensal é fixado em R$ 22.500,00 (vinte e dois mil e quinhentos reais), a ser pago até o dia 10 de cada mês subsequente ao vencido, mediante boleto bancário.
O valor global estimado do contrato para o período é de R$ 540.000,00.
Parágrafo Único: Não haverá índice de reajuste periódico estipulado no presente termo.

CLÁUSULA TERCEIRA - DA RESCISÃO E AVISO PRÉVIO
A parte que desejar rescindir o contrato antes do término deverá comunicar por escrito com aviso prévio de 30 dias, sujeitando-se à multa compensatória equivalente a 3 aluguéis vigentes.

São Paulo, 01 de dezembro de 2024.

______________________________________
LOCADOR: Representante Faria Lima Ltda
CPF: 112.334.556-78

______________________________________
LOCATÁRIO: Diretor InovaPrev S.A.
CPF: 998.887.776-55

(Atenção: Ausência de testemunhas instrumentárias identificadas no documento)
`
  },
  {
    id: 'sample-trabalho-temporario',
    name: 'Contrato de Trabalho Temporário (Lei 6.019/74)',
    type: 'Temporário',
    description: 'Contrato de safra com duração estipulada de 9 meses (excede teto legal de 180 dias).',
    content: `CONTRATO DE TRABALHO TEMPORÁRIO
REGIDO PELA LEI Nº 6.019/1974 E DECRETO Nº 10.060/2019

EMPREGADOR: AGROLOGÍSTICA DO BRASIL S.A., CNPJ nº 05.123.456/0001-99.
EMPREGADA TEMPORÁRIA: CAROLINA REIS MENEZES, CPF nº 456.789.123-00, residente em Campinas/SP.

CLÁUSULA 1ª - DA VIGÊNCIA E JUSTIFICATIVA
A Contratada prestará serviços em caráter estritamente temporário para atendimento à demanda sazonal de colheita e armazenagem.
A vigência do presente contrato será de 9 meses, com início em 15 de janeiro de 2026 e término previsto em 15 de outubro de 2026.

CLÁUSULA 2ª - DA REMUNERAÇÃO
A Empregada perceberá a remuneração mensal de R$ 4.800,00 (quatro mil e oitocentos reais), a ser paga até o 5º dia útil do mês subsequente.

CLÁUSULA 3ª - DAS TESTEMUNHAS
O presente contrato é firmado pelas partes perante duas testemunhas idôneas.

Campinas, 15 de janeiro de 2026.

___________________________________
Agrologística do Brasil S.A.
CPF Representante: 321.654.987-00

___________________________________
Carolina Reis Menezes
CPF: 456.789.123-00

TESTEMUNHAS:
1. ___________________________
Nome: Patricia Gomes
CPF: 222.333.444-55

2. ___________________________
Nome: Rafael Souza
CPF: 666.777.888-99
`
  },
  {
    id: 'sample-prestacao-pj',
    name: 'Contrato de Prestação de Serviços de TI e Nuvem',
    type: 'Prestação de Serviços',
    description: 'Prestação de serviços contínuos com renovação automática e apenas 5 dias de aviso prévio.',
    content: `CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE INFRAESTRUTURA CLOUD

CONTRATANTE: BANCO DIGITAL FUTURO S.A., CNPJ nº 33.111.222/0001-33.
CONTRATADA: CLOUD OPS SERVIÇOS DE HOSPEDAGEM LTDA, CNPJ nº 44.222.333/0001-44.

CLÁUSULA 1 - OBJETO E VIGÊNCIA
Prestação de serviços de sustentação de servidores em nuvem.
O contrato vigerá por 12 meses, com início em 01 de fevereiro de 2025 e término em 01 de fevereiro de 2026.
O contrato terá renovação automática por iguais períodos sucessivos, salvo manifestação em contrário com aviso prévio de 5 dias.

CLÁUSULA 2 - PREÇO E REAJUSTE
O valor mensal da prestação é de R$ 18.000,00, reajustado anualmente pela variação acumulada do IPCA.

Brasília, 01 de fevereiro de 2025.

___________________________________
Banco Digital Futuro S.A.
CPF: 777.888.999-00

___________________________________
Cloud Ops Ltda
CPF: 111.222.333-44

TESTEMUNHAS:
1. _________________________________
Nome: Thiago Ferreira
CPF: 555.444.333-22
`
  }
];
