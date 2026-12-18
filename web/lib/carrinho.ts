"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Pedido } from "./pedido";

export interface Endereco {
  id: string;
  apelido: string;
  cep: string;
  rua: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  uf: string;
}

export interface Usuario {
  email: string;
  nome: string;
}

interface Estado {
  /** Sessão de demonstração: sem backend, vale só neste navegador. */
  usuario: Usuario | null;
  enderecos: Endereco[];
  entrar: (email: string) => void;
  sair: () => void;
  atualizarNome: (nome: string) => void;
  salvarEndereco: (e: Endereco) => void;
  removerEndereco: (id: string) => void;
  /** Apaga tudo o que este navegador guarda (exclusão de conta). */
  apagarTudo: () => void;
  /** Slugs das peças no carrinho. Peça única: nunca repete. */
  itens: string[];
  salvos: string[];
  /** E-mails por peça vendida (alerta "avise-me"). Mock local até haver backend. */
  alertas: Record<string, string>;
  pedidos: Pedido[];
  /** Mini-carrinho aberto. Não persiste. */
  miniAberto: boolean;
  abrirMini: (aberto: boolean) => void;
  registrarPedido: (p: Pedido) => void;
  adicionar: (slug: string) => void;
  remover: (slug: string) => void;
  limpar: () => void;
  alternarSalvo: (slug: string) => void;
  criarAlerta: (slug: string, email: string) => void;
}

/**
 * Estado local do cliente (carrinho, salvos, alertas). `skipHydration` evita
 * divergência entre servidor e cliente: HidrataStores reidrata após a montagem.
 */
export const useLoja = create<Estado>()(
  persist(
    (set) => ({
      usuario: null,
      enderecos: [],
      entrar: (email) => set((s) => ({ usuario: { email, nome: s.usuario?.email === email ? s.usuario.nome : "" } })),
      sair: () => set({ usuario: null }),
      atualizarNome: (nome) => set((s) => (s.usuario ? { usuario: { ...s.usuario, nome } } : s)),
      salvarEndereco: (e) => set((s) => ({ enderecos: s.enderecos.some((x) => x.id === e.id) ? s.enderecos.map((x) => (x.id === e.id ? e : x)) : [...s.enderecos, e] })),
      removerEndereco: (id) => set((s) => ({ enderecos: s.enderecos.filter((x) => x.id !== id) })),
      apagarTudo: () => set({ usuario: null, enderecos: [], itens: [], salvos: [], alertas: {}, pedidos: [] }),
      itens: [],
      salvos: [],
      alertas: {},
      pedidos: [],
      miniAberto: false,
      abrirMini: (aberto) => set({ miniAberto: aberto }),
      registrarPedido: (p) => set((s) => ({ pedidos: [p, ...s.pedidos], itens: [] })),
      adicionar: (slug) => set((s) => (s.itens.includes(slug) ? s : { itens: [...s.itens, slug] })),
      remover: (slug) => set((s) => ({ itens: s.itens.filter((i) => i !== slug) })),
      limpar: () => set({ itens: [] }),
      alternarSalvo: (slug) =>
        set((s) => ({
          salvos: s.salvos.includes(slug) ? s.salvos.filter((i) => i !== slug) : [...s.salvos, slug],
        })),
      criarAlerta: (slug, email) => set((s) => ({ alertas: { ...s.alertas, [slug]: email } })),
    }),
    {
      name: "sh-loja",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({ usuario: s.usuario, enderecos: s.enderecos, itens: s.itens, salvos: s.salvos, alertas: s.alertas, pedidos: s.pedidos }),
    },
  ),
);
