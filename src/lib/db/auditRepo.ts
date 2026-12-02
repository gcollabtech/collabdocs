import { getDatabase } from './index';
import { getSupabaseAdmin, isSupabaseConfigured, isServerlessProduction } from '@/lib/supabase/server';

export interface AuditLogEntry {
  id: string;
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  acao: string;
  entidade: 'contracts' | 'users' | 'documents' | 'auth' | 'companies';
  entidadeId?: string | null;
  detalhes?: Record<string, unknown> | null;
  createdAt: string;
}

export async function logAudit(entry: {
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  acao: string;
  entidade: 'contracts' | 'users' | 'documents' | 'auth' | 'companies';
  entidadeId?: string | null;
  detalhes?: Record<string, unknown> | null;
}): Promise<void> {
  const id = `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();

  try {
    if (isServerlessProduction() && !isSupabaseConfigured()) {
      return;
    }
    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { error } = await supabase.from('audit_logs').insert({
        id,
        user_id: entry.userId || null,
        user_name: entry.userName || null,
        user_email: entry.userEmail || null,
        acao: entry.acao,
        entidade: entry.entidade,
        entidade_id: entry.entidadeId || null,
        detalhes_json: entry.detalhes || null,
        created_at: now
      });
      if (error) {
        console.error('Supabase logAudit error:', error.message);
      }
      return;
    }

    const db = getDatabase();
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

export async function getRecentAuditLogs(limit: number = 50): Promise<AuditLogEntry[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('id, user_id, user_name, user_email, acao, entidade, entidade_id, detalhes_json, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Supabase audit logs: ${error.message}`);
    }

    interface SupabaseAuditRow {
      id: string;
      user_id: string | null;
      user_name: string | null;
      user_email: string | null;
      acao: string;
      entidade: string;
      entidade_id: string | null;
      detalhes_json: Record<string, unknown> | null;
      created_at: string;
    }

    return ((data || []) as SupabaseAuditRow[]).map(r => ({
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      userEmail: r.user_email,
      acao: r.acao,
      entidade: r.entidade as AuditLogEntry['entidade'],
      entidadeId: r.entidade_id,
      detalhes: r.detalhes_json,
      createdAt: r.created_at
    }));
  }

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
