import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { INITIAL_CONTRACTS } from '@/lib/mockData';
import { Contract } from '@/types/contract';

let dbInstance: DatabaseSync | null = null;

function resolveWritableDbPath(): string {
  // Em ambientes serverless read-only (ex.: Vercel), usar /tmp
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), 'collabdocs.db');
  }

  const localDir = path.join(process.cwd(), 'data');
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    fs.accessSync(localDir, fs.constants.W_OK);
    return path.join(localDir, 'collabdocs.db');
  } catch {
    return path.join(os.tmpdir(), 'collabdocs.db');
  }
}

export function getDatabase(): DatabaseSync {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = resolveWritableDbPath();
  let db: DatabaseSync;
  try {
    db = new DatabaseSync(dbPath);
  } catch {
    // Último recurso se até /tmp estiver indisponível
    db = new DatabaseSync(':memory:');
  }

  // Habilitar Foreign Keys e WAL (Write-Ahead Logging)
  db.exec('PRAGMA foreign_keys = ON;');
  try {
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA synchronous = NORMAL;');
  } catch {
    // :memory: ou filesystem sem suporte a WAL
  }

  // Inicializar esquema de tabelas
  initializeSchema(db);

  // Semear dados padrão se vazio
  seedInitialData(db);

  dbInstance = db;
  return dbInstance;
}

function initializeSchema(db: DatabaseSync) {
  db.exec(`
    -- 0. TABELA DE EMPRESAS / FILIAIS
    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      cnpj TEXT UNIQUE NOT NULL,
      razao_social TEXT NOT NULL,
      nome_fantasia TEXT,
      endereco TEXT NOT NULL,
      tipo_unidade TEXT NOT NULL DEFAULT 'filial',
      status TEXT NOT NULL DEFAULT 'ativo',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_companies_cnpj ON companies(cnpj);
    CREATE INDEX IF NOT EXISTS idx_companies_status ON companies(status);

    -- 1. TABELA DE USUÁRIOS
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL,
      avatar_initials TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ativo',
      password_hash TEXT NOT NULL,
      access_all_companies INTEGER NOT NULL DEFAULT 1,
      allowed_company_ids TEXT NOT NULL DEFAULT '[]',
      access_all_contract_types INTEGER NOT NULL DEFAULT 1,
      allowed_contract_types TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

    -- 2. TABELA DE CONTRATOS
    CREATE TABLE IF NOT EXISTS contracts (
      id TEXT PRIMARY KEY,
      company_id TEXT REFERENCES companies(id) ON DELETE SET NULL,
      titulo TEXT NOT NULL,
      numero_contrato TEXT,
      tipo TEXT NOT NULL,
      status TEXT NOT NULL,
      resumo TEXT,
      data_contrato TEXT NOT NULL,
      validade TEXT NOT NULL,
      valores_json TEXT NOT NULL,
      prazos_json TEXT NOT NULL,
      anomalias_json TEXT NOT NULL,
      topicos_json TEXT DEFAULT '[]',
      dias_para_vencer INTEGER,
      nome_arquivo_original TEXT,
      tamanho_arquivo INTEGER,
      data_upload TEXT NOT NULL,
      texto_original TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_contracts_company_id ON contracts(company_id);
    CREATE INDEX IF NOT EXISTS idx_contracts_tipo ON contracts(tipo);
    CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
    CREATE INDEX IF NOT EXISTS idx_contracts_validade ON contracts(validade);

    -- 3. TABELA DE PARTES DO CONTRATO
    CREATE TABLE IF NOT EXISTS contract_parties (
      id TEXT PRIMARY KEY,
      contract_id TEXT NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
      nome TEXT NOT NULL,
      tipo_papel TEXT NOT NULL,
      documento TEXT NOT NULL,
      email TEXT,
      representante_legal TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_parties_contract ON contract_parties(contract_id);
    CREATE INDEX IF NOT EXISTS idx_parties_documento ON contract_parties(documento);

    -- 4. TABELA DE ASSINANTES E TESTEMUNHAS
    CREATE TABLE IF NOT EXISTS contract_signers (
      id TEXT PRIMARY KEY,
      contract_id TEXT NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
      nome TEXT NOT NULL,
      documento TEXT NOT NULL,
      papel TEXT NOT NULL,
      tipo TEXT NOT NULL,
      assinado INTEGER NOT NULL DEFAULT 1,
      data_assinatura TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_signers_contract ON contract_signers(contract_id);
    CREATE INDEX IF NOT EXISTS idx_signers_tipo ON contract_signers(tipo);

    -- 5. TABELA DE DOCUMENTOS E ARQUIVOS FÍSICOS
    CREATE TABLE IF NOT EXISTS contract_documents (
      id TEXT PRIMARY KEY,
      contract_id TEXT NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
      nome_arquivo TEXT NOT NULL,
      tamanho_bytes INTEGER NOT NULL,
      mimetype TEXT NOT NULL,
      texto_extraido TEXT,
      arquivo_base64 TEXT,
      criado_em TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_documents_contract ON contract_documents(contract_id);

    -- 6. TABELA DE AUDITORIA E LOGS
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      user_name TEXT,
      user_email TEXT,
      acao TEXT NOT NULL,
      entidade TEXT NOT NULL,
      entidade_id TEXT,
      detalhes_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
  `);

  // Garantir colunas incrementais em bancos SQLite já existentes
  const migrations = [
    "ALTER TABLE contracts ADD COLUMN topicos_json TEXT DEFAULT '[]';",
    "ALTER TABLE contracts ADD COLUMN company_id TEXT REFERENCES companies(id) ON DELETE SET NULL;",
    "ALTER TABLE users ADD COLUMN access_all_companies INTEGER NOT NULL DEFAULT 1;",
    "ALTER TABLE users ADD COLUMN allowed_company_ids TEXT NOT NULL DEFAULT '[]';",
    "ALTER TABLE users ADD COLUMN access_all_contract_types INTEGER NOT NULL DEFAULT 1;",
    "ALTER TABLE users ADD COLUMN allowed_contract_types TEXT NOT NULL DEFAULT '[]';"
  ];
  for (const sql of migrations) {
    try {
      db.exec(sql);
    } catch {
      // coluna já existe
    }
  }
}

function seedInitialData(db: DatabaseSync) {
  // 1. Verificar e semear Usuários
  const userCount = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;

  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (id, name, email, role, avatar_initials, status, password_hash, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const now = new Date().toISOString();

    insertUser.run(
      'usr-1',
      'Rodrigo Fragoso',
      'admin@collab.com.br',
      'Diretor Jurídico',
      'RF',
      'ativo',
      'collab2026',
      '2024-01-15T10:00:00Z',
      now
    );

    insertUser.run(
      'usr-2',
      'Mariana Duarte',
      'juridico@collab.com.br',
      'Gestor de Contratos',
      'MD',
      'ativo',
      'juridico123',
      '2024-03-10T10:00:00Z',
      now
    );

    insertUser.run(
      'usr-3',
      'Lucas Silveira',
      'compliance@collab.com.br',
      'Analista de Compliance',
      'LS',
      'ativo',
      'compliance123',
      '2024-06-20T10:00:00Z',
      now
    );
  }

  // 2. Verificar e semear Contratos
  const contractCount = (db.prepare('SELECT COUNT(*) as count FROM contracts').get() as { count: number }).count;

  if (contractCount === 0 && Array.isArray(INITIAL_CONTRACTS)) {
    const insertContract = db.prepare(`
      INSERT INTO contracts (
        id, titulo, numero_contrato, tipo, status, resumo, data_contrato, validade,
        valores_json, prazos_json, anomalias_json, dias_para_vencer,
        nome_arquivo_original, tamanho_arquivo, data_upload, texto_original, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?
      )
    `);

    const insertParty = db.prepare(`
      INSERT INTO contract_parties (id, contract_id, nome, tipo_papel, documento, email, representante_legal)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const insertSigner = db.prepare(`
      INSERT INTO contract_signers (id, contract_id, nome, documento, papel, tipo, assinado, data_assinatura)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const c of INITIAL_CONTRACTS as Contract[]) {
      const now = new Date().toISOString();
      insertContract.run(
        c.id,
        c.titulo,
        c.numeroContrato || null,
        c.tipo,
        c.status,
        c.resumo || null,
        c.dataContrato,
        c.validade,
        JSON.stringify(c.valores),
        JSON.stringify(c.prazos),
        JSON.stringify(c.anomalias || []),
        c.diasParaVencer !== undefined ? c.diasParaVencer : null,
        c.nomeArquivoOriginal || null,
        c.tamanhoArquivo || null,
        c.dataUpload || now,
        c.textoOriginal || null,
        c.dataUpload || now,
        now
      );

      if (c.partes) {
        for (const p of c.partes) {
          insertParty.run(
            p.id,
            c.id,
            p.nome,
            p.tipoPapel,
            p.documento,
            p.email || null,
            p.representanteLegal || null
          );
        }
      }

      if (c.assinantesETestemunhas) {
        for (const s of c.assinantesETestemunhas) {
          insertSigner.run(
            s.id,
            c.id,
            s.nome,
            s.documento,
            s.papel,
            s.tipo,
            s.assinado ? 1 : 0,
            s.dataAssinatura || null
          );
        }
      }
    }
  }
}
