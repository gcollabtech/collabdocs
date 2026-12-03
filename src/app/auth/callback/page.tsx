'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClientAsync } from '@/lib/supabase/client';
import { completeGoogleLogin } from '@/lib/authService';
import { useTheme } from '@/contexts/ThemeContext';
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react';

export default function AuthCallbackPage() {
  const router = useRouter();
  const { isDark } = useTheme();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusText, setStatusText] = useState('Validando sua conta Google...');

  useEffect(() => {
    let active = true;

    async function processGoogleCallback() {
      const { client: supabase, missing } = await getSupabaseBrowserClientAsync();
      if (!supabase) {
        if (active) {
          const missingText =
            missing.length > 0
              ? missing.join(' e ')
              : 'NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY';
          setErrorMsg(`Supabase não configurado neste ambiente. Verifique na Vercel: ${missingText}.`);
        }
        return;
      }

      try {
        const params = new URLSearchParams(window.location.search);
        const oauthError = params.get('error_description') || params.get('error');
        if (oauthError) {
          if (active) setErrorMsg(decodeURIComponent(oauthError));
          return;
        }

        const code = params.get('code');
        let accessToken: string | undefined;

        if (code) {
          setStatusText('Confirmando autenticação com o Google...');
          const { data: exchanged, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            // Caso o detectSessionInUrl já tenha consumido o code automaticamente
            const { data: existingSession } = await supabase.auth.getSession();
            accessToken = existingSession.session?.access_token;
            if (!accessToken) {
              if (active) setErrorMsg(exchangeError.message || 'Falha ao concluir autenticação com o Google.');
              return;
            }
          } else {
            accessToken = exchanged.session?.access_token;
          }
        } else {
          const { data: existingSession } = await supabase.auth.getSession();
          accessToken = existingSession.session?.access_token;
        }

        if (!accessToken) {
          if (active) {
            setErrorMsg('Sessão Google não encontrada no retorno. Tente fazer login novamente.');
          }
          return;
        }

        setStatusText('Verificando seu perfil e permissões no CollabDocs...');
        const result = await completeGoogleLogin(accessToken);

        if (result.success && result.session) {
          router.replace('/');
          return;
        }

        // Usuário Google não autorizado/inativo no CollabDocs: encerrar sessão OAuth
        await supabase.auth.signOut().catch(() => {});
        const msg = result.error || 'Não foi possível autorizar o acesso com esta conta Google.';
        router.replace(`/?authError=${encodeURIComponent(msg)}`);
      } catch (err) {
        console.error('Erro no callback Google OAuth:', err);
        if (active) {
          setErrorMsg('Erro inesperado ao concluir o login com Google. Tente novamente.');
        }
      }
    }

    processGoogleCallback();

    return () => {
      active = false;
    };
  }, [router]);

  const logoSrc = isDark ? '/logo/collabdocs-dark-mode.png' : '/logo/collabdocs-transparent.png';

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-4 transition-colors ${
      isDark ? 'bg-[#08090C] text-slate-100' : 'bg-[#F4F6F9] text-slate-800'
    }`}>
      <div className={`w-full max-w-md rounded-3xl border p-8 text-center space-y-6 ${
        isDark ? 'bg-[#12141D] border-white/[0.08] shadow-2xl' : 'bg-white border-slate-200 shadow-xl'
      }`}>
        <div className="flex justify-center">
          <img
            src={logoSrc}
            alt="CollabDocs"
            className="h-16 w-auto object-contain"
          />
        </div>

        {errorMsg ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#E5484D]/10 border border-[#E5484D]/30 text-[#FF6369] text-xs flex items-start gap-3 text-left">
              <AlertCircle className="w-5 h-5 text-[#E5484D] shrink-0 mt-0.5" />
              <div>
                <p className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Não foi possível concluir o acesso</p>
                <p className="mt-1 leading-relaxed">{errorMsg}</p>
              </div>
            </div>

            <button
              onClick={() => router.replace('/')}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#FE5301] hover:bg-[#FF6A1A] text-white font-black text-xs rounded-xl shadow-lg shadow-[#FE5301]/25 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar para a tela de login</span>
            </button>
          </div>
        ) : (
          <div className="py-4 space-y-3">
            <Loader2 className="w-9 h-9 text-[#FE5301] animate-spin mx-auto" />
            <p className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {statusText}
            </p>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Você será redirecionado automaticamente ao portal.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
