'use client';

import React from 'react';
import { ContractAnomaly } from '@/types/contract';
import { useTheme } from '@/contexts/ThemeContext';
import { AlertTriangle, AlertCircle, Info, CheckCircle2 } from 'lucide-react';

interface Props {
  anomalias: ContractAnomaly[];
  compact?: boolean;
}

export const ContractAnomalyBadge: React.FC<Props> = ({ anomalias, compact = false }) => {
  const { isDark } = useTheme();

  if (!anomalias || anomalias.length === 0) {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border ${
        isDark
          ? 'text-[#4CC38A] bg-[#30A46C]/15 border-[#30A46C]/30'
          : 'text-emerald-700 bg-emerald-50 border-emerald-200'
      }`}>
        <CheckCircle2 className="w-3.5 h-3.5" />
        Em Conformidade
      </span>
    );
  }

  const hasHigh = anomalias.some(a => a.severidade === 'alta');
  const count = anomalias.length;

  if (compact) {
    return (
      <span 
        title={`${count} inconsistência(s) jurídica(s) detectada(s)`}
        className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border ${
          hasHigh 
            ? (isDark
                ? 'bg-[#E5484D]/15 text-[#FF6369] border-[#E5484D]/40 animate-pulse'
                : 'bg-rose-50 text-rose-700 border-rose-300 animate-pulse')
            : (isDark
                ? 'bg-[#FE5301]/15 text-[#FF7A33] border-[#FE5301]/40'
                : 'bg-orange-50 text-[#D44200] border-orange-300')
        }`}
      >
        {hasHigh ? <AlertTriangle className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
        {count} {count === 1 ? 'Anomalia' : 'Anomalias'}
      </span>
    );
  }

  return (
    <div className="space-y-2.5">
      {anomalias.map((anom) => (
        <div
          key={anom.id}
          className={`p-3.5 rounded-xl border text-xs transition ${
            anom.severidade === 'alta'
              ? (isDark ? 'bg-[#E5484D]/10 border-[#E5484D]/30 text-[#FFB3B6]' : 'bg-rose-50 border-rose-200 text-slate-900')
              : anom.severidade === 'media'
              ? (isDark ? 'bg-[#FE5301]/10 border-[#FE5301]/30 text-[#F5DE96]' : 'bg-orange-50 border-orange-200 text-slate-900')
              : (isDark ? 'bg-[#30A46C]/10 border-[#30A46C]/30 text-[#9DE8C2]' : 'bg-emerald-50 border-emerald-200 text-slate-900')
          }`}
        >
          <div className="flex items-start gap-3">
            {anom.severidade === 'alta' ? (
              <AlertTriangle className="w-4 h-4 text-[#E5484D] shrink-0 mt-0.5" />
            ) : anom.severidade === 'media' ? (
              <AlertCircle className="w-4 h-4 text-[#FE5301] shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-[#30A46C] shrink-0 mt-0.5" />
            )}
            <div className="flex-1 space-y-1">
              <div className={`font-bold flex items-center justify-between gap-2 text-[13px] ${
                isDark ? 'text-white' : 'text-black'
              }`}>
                <span>{anom.descricao}</span>
                <span className={`uppercase text-[10px] px-2 py-0.5 rounded font-extrabold tracking-wider shrink-0 ${
                  anom.severidade === 'alta' 
                    ? (isDark ? 'bg-[#E5484D]/25 text-[#FF6369] border border-[#E5484D]/40' : 'bg-rose-100 text-rose-700 border border-rose-300')
                    : (isDark ? 'bg-[#FE5301]/25 text-[#FF7A33] border border-[#FE5301]/40' : 'bg-orange-100 text-[#D44200] border border-orange-300')
                }`}>
                  Severidade {anom.severidade}
                </span>
              </div>
              {anom.sugestao && (
                <p className={`text-[12px] leading-relaxed pt-0.5 ${isDark ? 'opacity-85' : 'text-slate-700'}`}>
                  <span className="text-[#FE5301] font-semibold">Ação jurídica corretiva:</span> {anom.sugestao}
                </p>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
