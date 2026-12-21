"use client";

import { create } from "zustand";
import type { EnderecoConta, ResumoConta, UsuarioConta } from "@/lib/api/conta/contrato";
import { ErroContaCliente, requisitarContaCliente } from "@/lib/api/conta/cliente";

interface EstadoConta {
  usuario: UsuarioConta | null;
  enderecos: EnderecoConta[];
  salvos: string[];
  alertas: Record<string, string>;
  carregando: boolean;
  carregado: boolean;
  erro: string | null;
  sessaoVerificada: boolean;
  definir: (resumo: ResumoConta) => void;
  verificarSessao: () => Promise<void>;
  carregar: () => Promise<void>;
  limpar: () => void;
}

export const useConta = create<EstadoConta>((set, get) => ({
  usuario: null,
  enderecos: [],
  salvos: [],
  alertas: {},
  carregando: false,
  carregado: false,
  erro: null,
  sessaoVerificada: false,
  definir: (resumo) => set({ ...resumo, carregando: false, carregado: true, sessaoVerificada: true, erro: null }),
  verificarSessao: async () => {
    if (get().sessaoVerificada || get().carregando) return;
    set({ carregando: true, erro: null });
    try {
      const resposta = await requisitarContaCliente<{ usuario: UsuarioConta | null }>("/api/sessao");
      if (!resposta.usuario) {
        set({ usuario: null, carregando: false, carregado: true, sessaoVerificada: true, erro: null });
        return;
      }
      const resumo = await requisitarContaCliente<ResumoConta>("/api/conta");
      get().definir(resumo);
    } catch (erro) {
      set({ carregando: false, carregado: true, sessaoVerificada: true, erro: erro instanceof Error ? erro.message : "Não foi possível carregar sua conta." });
    }
  },
  carregar: async () => {
    if (get().carregando || (get().carregado && !get().erro)) return;
    set({ carregando: true, erro: null });
    try {
      const resumo = await requisitarContaCliente<ResumoConta>("/api/conta");
      get().definir(resumo);
    } catch (erro) {
      if (erro instanceof ErroContaCliente && erro.status === 401) {
        set({ usuario: null, carregando: false, carregado: true, sessaoVerificada: true, erro: null });
      } else {
        set({ carregando: false, carregado: true, erro: erro instanceof Error ? erro.message : "Não foi possível carregar sua conta." });
      }
    }
  },
  limpar: () => set({ usuario: null, enderecos: [], salvos: [], alertas: {}, carregando: false, carregado: true, sessaoVerificada: true, erro: null }),
}));
