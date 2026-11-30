import React from 'react';
import { ContractAnomaly } from '@/types/contract';
import { AlertTriangle, AlertCircle, Info, CheckCircle2 } from 'lucide-react';

interface Props {
  anomalias: ContractAnomaly[];
  compact?: boolean;
}

export const ContractAnomalyBadge: React.FC<Props> = ({ anomalias, compact = false }) => {
  if (!anomalias || anomalias.length === 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4CC38A] bg-[#30A46C]/15 px-2.5 py-1 rounded-lg border border-[#30A46C]/30">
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
            ? 'bg-[#E5484D]/15 text-[#FF6369] border-[#E5484D]/40 animate-pulse' 
            : 'bg-[#FE5301]/15 text-[#FF7A33] border-[#FE5301]/40'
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
              ? 'bg-[#E5484D]/10 border-[#E5484D]/30 text-[#FFB3B6]'
              : anom.severidade === 'media'
              ? 'bg-[#FE5301]/10 border-[#FE5301]/30 text-[#F5DE96]'
              : 'bg-[#30A46C]/10 border-[#30A46C]/30 text-[#9DE8C2]'
          }`}
        >
          <div className="flex items-start gap-3">
            {anom.severidade === 'alta' ? (
              <AlertTriangle className="w-4 h-4 text-[#E5484D] shrink-0 mt-0.5" />
            ) : anom.severidade === 'media' ? (
              <AlertCircle className="w-4 h-4 text-[#FF7A33] shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-[#30A46C] shrink-0 mt-0.5" />
            )}
            <div className="flex-1 space-y-1">
              <div className="font-bold flex items-center justify-between text-white text-[13px]">
                <span>{anom.descricao}</span>
                <span className={`uppercase text-[10px] px-2 py-0.5 rounded font-extrabold tracking-wider ${
                  anom.severidade === 'alta' 
                    ? 'bg-[#E5484D]/25 text-[#FF6369] border border-[#E5484D]/40' 
                    : 'bg-[#FE5301]/25 text-[#FF7A33] border border-[#FE5301]/40'
                }`}>
                  Severidade {anom.severidade}
                </span>
              </div>
              {anom.sugestao && (
                <p className="text-[12px] opacity-80 leading-relaxed pt-0.5">
                  <span className="text-[#FF7A33] font-semibold">Ação jurídica corretiva:</span> {anom.sugestao}
                </p>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
