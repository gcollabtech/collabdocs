import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import path from 'node:path';
import fs from 'node:fs';

export async function GET() {
  try {
    const db = getDatabase();
    const dbPath = path.join(process.cwd(), 'data', 'collabdocs.db');
    
    let fileSizeKb = 0;
    if (fs.existsSync(dbPath)) {
      const stats = fs.statSync(dbPath);
      fileSizeKb = Math.round(stats.size / 1024);
    }

    const totalUsers = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
    const totalContracts = (db.prepare('SELECT COUNT(*) as c FROM contracts').get() as { c: number }).c;
    const totalParties = (db.prepare('SELECT COUNT(*) as c FROM contract_parties').get() as { c: number }).c;
    const totalSigners = (db.prepare('SELECT COUNT(*) as c FROM contract_signers').get() as { c: number }).c;
    const totalDocs = (db.prepare('SELECT COUNT(*) as c FROM contract_documents').get() as { c: number }).c;
    const totalLogs = (db.prepare('SELECT COUNT(*) as c FROM audit_logs').get() as { c: number }).c;

    return NextResponse.json({
      success: true,
      engine: 'SQLite 3 (WAL mode)',
      databaseFile: 'data/collabdocs.db',
      fileSizeKb,
      counts: {
        users: totalUsers,
        contracts: totalContracts,
        contractParties: totalParties,
        contractSigners: totalSigners,
        documents: totalDocs,
        auditLogs: totalLogs
      }
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao obter estatísticas do banco';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
