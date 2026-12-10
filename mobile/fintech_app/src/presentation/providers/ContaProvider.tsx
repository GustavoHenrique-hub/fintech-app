import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { PREF_STORAGE_KEYS } from "../../core/constants/storageKeys";
import { preferencesStorage } from "../../data/storage/preferencesStorage";
import type { ContaFinanceira } from "../../domain/entities";
import { useContas } from "../hooks/useFinanceData";

interface ContaContextValue {
  contas: ContaFinanceira[];
  contaAtual: ContaFinanceira | null;
  isLoading: boolean;
  selecionarConta: (contaId: number) => void;
}

const ContaContext = createContext<ContaContextValue>({
  contas: [],
  contaAtual: null,
  isLoading: false,
  selecionarConta: () => {},
});

export function ContaProvider({ children }: { children: React.ReactNode }) {
  const { data: contas = [], isLoading } = useContas();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    preferencesStorage.getString(PREF_STORAGE_KEYS.CONTA_SELECIONADA_ID).then((raw) => {
      if (raw) {
        const parsed = Number.parseInt(raw, 10);
        if (Number.isFinite(parsed)) setSelectedId(parsed);
      }
    });
  }, []);

  const contaAtual = useMemo(() => {
    if (contas.length === 0) return null;
    if (selectedId) {
      const found = contas.find((c) => c.id === selectedId);
      if (found) return found;
    }
    return contas.find((c) => c.padrao) ?? contas[0] ?? null;
  }, [contas, selectedId]);

  const selecionarConta = (contaId: number) => {
    setSelectedId(contaId);
    preferencesStorage.setString(PREF_STORAGE_KEYS.CONTA_SELECIONADA_ID, String(contaId));
  };

  return (
    <ContaContext.Provider value={{ contas, contaAtual, isLoading, selecionarConta }}>
      {children}
    </ContaContext.Provider>
  );
}

export function useContaSelecionada(): ContaContextValue {
  return useContext(ContaContext);
}
