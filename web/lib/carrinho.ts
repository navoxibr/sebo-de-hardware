"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CarrinhoSnapshot } from "./api/checkout/contrato";
import type { Produto } from "./types";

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

function gravarLojaSemDadosDaConta() {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("sh-loja", JSON.stringify({ state: { contaMigrada: true }, version: 2 }));
}

interface Estado {
  /** Dados legados de conta ficam no navegador até a migração confirmada no login. */
  usuario: Usuario | null;
  enderecos: Endereco[];
  contaMigrada: boolean;
  entrar: (email: string) => void;
  sair: () => void;
  atualizarNome: (nome: string) => void;
  salvarEndereco: (e: Endereco) => void;
  removerEndereco: (id: string) => void;
  apagarTudo: () => void;
  dadosLegadosConta: () => { usuario: Usuario | null; enderecos: Endereco[]; salvos: string[]; alertas: Record<string, string> };
  concluirMigracaoConta: () => void;

  /** Estado em memória do snapshot vindo do servidor. Só o servidor conserva o conteúdo do carrinho. */
  carrinhoId: string | null;
  itens: string[];
  produtosCarrinho: Produto[];
  subtotalCarrinho: number;
  vendedoresCarrinho: { id: string; nome: string; quantidade: number }[];
  carrinhoCarregado: boolean;
  definirCarrinho: (carrinho: CarrinhoSnapshot) => void;
  limparCarrinhoLocal: () => void;

  salvos: string[];
  alertas: Record<string, string>;
  miniAberto: boolean;
  abrirMini: (aberto: boolean) => void;
  alternarSalvo: (slug: string) => void;
  criarAlerta: (slug: string, email: string) => void;
}

export const useLoja = create<Estado>()(
  persist(
    (set, get) => ({
      usuario: null,
      enderecos: [],
      contaMigrada: false,
      entrar: (email) => set((s) => ({ usuario: { email, nome: s.usuario?.email === email ? s.usuario.nome : "" } })),
      sair: () => set({ usuario: null }),
      atualizarNome: (nome) => set((s) => (s.usuario ? { usuario: { ...s.usuario, nome } } : s)),
      salvarEndereco: (e) => set((s) => ({ enderecos: s.enderecos.some((x) => x.id === e.id) ? s.enderecos.map((x) => (x.id === e.id ? e : x)) : [...s.enderecos, e] })),
      removerEndereco: (id) => set((s) => ({ enderecos: s.enderecos.filter((x) => x.id !== id) })),
      apagarTudo: () => set({ usuario: null, enderecos: [], contaMigrada: true, salvos: [], alertas: {} }),
      dadosLegadosConta: () => {
        const s = get();
        return { usuario: s.usuario, enderecos: s.enderecos, salvos: s.salvos, alertas: s.alertas };
      },
      concluirMigracaoConta: () => {
        set({ usuario: null, enderecos: [], salvos: [], alertas: {}, contaMigrada: true });
        gravarLojaSemDadosDaConta();
      },

      carrinhoId: null,
      itens: [],
      produtosCarrinho: [],
      subtotalCarrinho: 0,
      vendedoresCarrinho: [],
      carrinhoCarregado: false,
      definirCarrinho: (carrinho) => set({
        carrinhoId: carrinho.id,
        itens: carrinho.itens.map((produto) => produto.slug),
        produtosCarrinho: carrinho.itens,
        subtotalCarrinho: carrinho.subtotal,
        vendedoresCarrinho: carrinho.vendedores,
        carrinhoCarregado: true,
      }),
      limparCarrinhoLocal: () => set({ carrinhoId: null, itens: [], produtosCarrinho: [], subtotalCarrinho: 0, vendedoresCarrinho: [], carrinhoCarregado: false }),

      salvos: [],
      alertas: {},
      miniAberto: false,
      abrirMini: (aberto) => set({ miniAberto: aberto }),
      alternarSalvo: (slug) => set((s) => ({ salvos: s.salvos.includes(slug) ? s.salvos.filter((i) => i !== slug) : [...s.salvos, slug] })),
      criarAlerta: (slug, email) => set((s) => ({ alertas: { ...s.alertas, [slug]: email } })),
    }),
    {
      name: "sh-loja",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: 2,
      migrate: (persistido) => {
        const estado = (persistido ?? {}) as Partial<Estado>;
        return {
          usuario: estado.usuario ?? null,
          enderecos: estado.enderecos ?? [],
          contaMigrada: estado.contaMigrada ?? false,
          salvos: estado.salvos ?? [],
          alertas: estado.alertas ?? {},
          // Carrinhos e pedidos anteriores são migrados ao servidor pela hidratação inicial.
          itens: estado.itens ?? [],
        } as Estado;
      },
      partialize: (s) => s.contaMigrada
        ? { contaMigrada: true }
        : { usuario: s.usuario, enderecos: s.enderecos, salvos: s.salvos, alertas: s.alertas, contaMigrada: false },
    },
  ),
);
