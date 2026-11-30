import { getDatabase } from './index';

export interface AuditLogEntry {
  id: string;
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  acao: string;
  entidade: 'contracts' | 'users' | 'documents' | 'auth';
  entidadeId?: string | null;
  detalhes?: Record<string, unknown> | null;
  createdAt: string;
}

export function logAudit(entry: {
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  acao: string;
  entidade: 'contracts' | 'users' | 'documents' | 'auth';
  entidadeId?: string | null;
  detalhes?: Record<string, unknown> | null;
}): void {
  try {
    const db = getDatabase();
    const id = `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO audit_logs (id, user_id, user_name, user_email, acao, entidade, entidade_id, detalhes_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      entry.userId || null,
      entry.userName || null,
      entry.userEmail || null,
      entry.acao,
      entry.entidade,
      entry.entidadeId || null,
      entry.detalhes ? JSON.stringify(entry.detalhes) : null,
      now
    );
  } catch (err) {
    console.error('Falha ao registrar log de auditoria:', err);
  }
}

export function getRecentAuditLogs(limit: number = 50): AuditLogEntry[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, user_id as userId, user_name as userName, user_email as userEmail, acao, entidade, entidade_id as entidadeId, detalhes_json, created_at as createdAt
    FROM audit_logs
    ORDER BY created_at DESC
    LIMIT ?
  `);

  interface AuditRow {
    id: string;
    userId: string | null;
    userName: string | null;
    userEmail: string | null;
    acao: string;
    entidade: string;
    entidadeId: string | null;
    detalhes_json: string | null;
    createdAt: string;
  }

  const rows = stmt.all(limit) as unknown as AuditRow[];

  return rows.map(r => ({
    id: r.id,
    userId: r.userId,
    userName: r.userName,
    userEmail: r.userEmail,
    acao: r.acao,
    entidade: r.entidade as AuditLogEntry['entidade'],
    entidadeId: r.entidadeId,
    detalhes: r.detalhes_json ? JSON.parse(r.detalhes_json) : null,
    createdAt: r.createdAt
  }));
}
