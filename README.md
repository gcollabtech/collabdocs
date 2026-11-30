# CollabDocs - Portal de Gestão Inteligente e Leitura de Contratos (CLM)

Portal completo para **gestão, leitura automatizada, extração de variáveis e auditoria de contratos** de múltiplos modelos (Trabalho CLT/PJ, Aluguéis Comerciais/Residenciais, Temporários, Prestação de Serviços, NDA, etc.).

---

## 🚀 Funcionalidades Principais

### 1. Importação & Leitura Automatizada de Documentos
- Suporta arquivos **PDF**, **DOCX** e **TXT**.
- Extrai e isola automaticamente os itens variáveis solicitados:
  - 📅 **Data do Contrato:** Celebração e início da vigência.
  - ⏳ **Validade:** Prazo final estipulado ou indeterminado.
  - 💰 **Valores:** Valor mensal, valor total/global, dia de vencimento, multas e índices de reajuste (IPCA, IGP-M, INPC, etc.).
  - ⏱️ **Prazos:** Duração em meses, aviso prévio, prazos limites para manifestação contra renovação automática.
  - 🏢 **Partes Envolvidas:** Qualificação de Contratante, Contratada, Locador, Locatário, Empregador, Empregado com CPF e CNPJ.
  - ✍️ **Assinantes Legais & Testemunhas:** Separação entre signatários legais e testemunhas instrumentárias com documentos e cargos.

### 2. Radar de Vencimentos e Alertas em Dashboards
- **Alertas de Vigência:**
  - 🔴 **Vencidos:** Contratos expirados pendentes de aditivo ou rescisão formal.
  - 🟠 **Próximos do Vencimento (≤ 30 dias):** Notificações antecipadas para negociação de renovação ou envio de aviso prévio.
  - 🟢 **Vigentes:** Contratos com prazos regulares sob monitoramento.

### 3. Motor de Auditoria e "Informações Fora de Padrão" (Anomalias Jurídicas)
O sistema audita automaticamente cada contrato importado e sinaliza flags de risco:
- ⚠️ **Ausência de 2 Testemunhas:** Essencial em contratos civis, locações e prestação de serviços para manter a força de título executivo extrajudicial (Art. 784, III do CPC).
- ⚠️ **Contratos Longos sem Índice de Reajuste:** Contratos &ge; 12 meses sem previsão de IPCA/IGP-M para evitar defasagem financeira.
- ⚠️ **Trabalho Temporário Excedendo o Teto Legal:** Alerta caso ultrapasse o limite de 180 dias previsto na Lei nº 6.019/74.
- ⚠️ **Renovação Automática com Aviso Inexistente/Reduzido:** Risco de prorrogação involuntária.
- ⚠️ **Inconsistência de Datas ou Partes sem Documento (CPF/CNPJ).**

### 4. Demonstração Integrada (1-Clique)
O modal de importação possui uma aba **"Modelos de Demonstração"** com contratos reais (Locação Comercial, Trabalho Temporário da Lei 6.019, Prestação de Serviços Cloud) prontos para teste imediato de extração e auditoria.

---

## 🛠️ Tecnologias Utilizadas
- **Next.js 16 (App Router)** com **TypeScript** e **React 19**
- **Tailwind CSS** para interface moderna, limpa e responsiva
- **Lucide React** para ícones semânticos e visuais
- **pdf-parse** & **mammoth** para extração de texto de PDFs e DOCXs
- **Motor NLP & Regras Heurísticas** para mapeamento e detecção de anomalias

---

## 💻 Como Rodar o Projeto

```bash
# Instalar dependências (caso necessário)
npm install

# Iniciar servidor de desenvolvimento
npm run dev

# Acesse no navegador:
http://localhost:3000
```
