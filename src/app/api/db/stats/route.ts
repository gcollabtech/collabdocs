import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import {
  getMissingSupabaseVars,
  getSupabaseAdmin,
  getSupabaseUrl,
  isServerlessProduction,
  isSupabaseConfigured
} from '@/lib/supabase/server';
import path from 'node:path';
import fs from 'node:fs';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0'
};

export async function GET(req: NextRequest) {
  // Garante avaliação dinâmica em cada requisição
  void req.headers.get('host');

  try {
    if (isServerlessProduction() && !isSupabaseConfigured()) {
      const missingVars = getMissingSupabaseVars();
      return NextResponse.json(
        {
          success: false,
          provider: 'unconfigured',
          vercelEnv: process.env.VERCEL_ENV || null,
          engine: `Supabase não configurado na Vercel (faltam: ${missingVars.join(', ')})`,
          missingVars,
          error: `Variáveis do Supabase ausentes na Vercel: ${missingVars.join(', ')}. Configure em Settings → Environment Variables (marcando Production) e faça Redeploy.`
        },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    const supabase = getSupabaseAdmin();
    if (supabase) {
      const [usersRes, companiesRes, contractsRes, partiesRes, signersRes, docsRes, logsRes] = await Promise.all([
        supabase.from('users').select('*', { count: 'exact', head: true }),
        supabase.from('companies').select('*', { count: 'exact', head: true }),
        supabase.from('contracts').select('*', { count: 'exact', head: true }),
        supabase.from('contract_parties').select('*', { count: 'exact', head: true }),
        supabase.from('contract_signers').select('*', { count: 'exact', head: true }),
        supabase.from('contract_documents').select('*', { count: 'exact', head: true }),
        supabase.from('audit_logs').select('*', { count: 'exact', head: true })
      ]);

      const firstError =
        usersRes.error ||
        companiesRes.error ||
        contractsRes.error ||
        partiesRes.error ||
        signersRes.error ||
        docsRes.error ||
        logsRes.error;

      if (firstError) {
        throw new Error(`Erro ao consultar Supabase: ${firstError.message}`);
      }

      return NextResponse.json(
        {
          success: true,
          provider: 'supabase',
          engine: 'Supabase PostgreSQL 17',
          projectUrl: getSupabaseUrl(),
          counts: {
            users: usersRes.count ?? 0,
            companies: companiesRes.count ?? 0,
            contracts: contractsRes.count ?? 0,
            contractParties: partiesRes.count ?? 0,
            contractSigners: signersRes.count ?? 0,
            documents: docsRes.count ?? 0,
            auditLogs: logsRes.count ?? 0
          }
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    const db = getDatabase();
    const dbPath = path.join(process.cwd(), 'data', 'collabdocs.db');

    let fileSizeKb = 0;
    if (fs.existsSync(dbPath)) {
      const stats = fs.statSync(dbPath);
      fileSizeKb = Math.round(stats.size / 1024);
    }

    const totalUsers = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
    const totalCompanies = (db.prepare('SELECT COUNT(*) as c FROM companies').get() as { c: number }).c;
    const totalContracts = (db.prepare('SELECT COUNT(*) as c FROM contracts').get() as { c: number }).c;
    const totalParties = (db.prepare('SELECT COUNT(*) as c FROM contract_parties').get() as { c: number }).c;
    const totalSigners = (db.prepare('SELECT COUNT(*) as c FROM contract_signers').get() as { c: number }).c;
    const totalDocs = (db.prepare('SELECT COUNT(*) as c FROM contract_documents').get() as { c: number }).c;
    const totalLogs = (db.prepare('SELECT COUNT(*) as c FROM audit_logs').get() as { c: number }).c;

    return NextResponse.json(
      {
        success: true,
        provider: 'sqlite',
        engine: 'SQLite 3 (Fallback local — adicione SUPABASE_SECRET_KEY em .env.local)',
        databaseFile: 'data/collabdocs.db',
        fileSizeKb,
        counts: {
          users: totalUsers,
          companies: totalCompanies,
          contracts: totalContracts,
          contractParties: totalParties,
          contractSigners: totalSigners,
          documents: totalDocs,
          auditLogs: totalLogs
        }
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao obter estatísticas do banco';
    return NextResponse.json(
      { success: false, provider: 'error', error: message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
