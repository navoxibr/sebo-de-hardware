"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FormularioAnuncio } from "@/components/vender/formulario-anuncio";
import { respostaAnuncioDetalheSchema } from "@/lib/anuncios/conta";

export function EditarAnuncioConta({ id }: { id: string }) {
  const [detalhe, setDetalhe] = useState<ReturnType<typeof respostaAnuncioDetalheSchema.parse> | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    void fetch(`/api/conta/anuncios/${encodeURIComponent(id)}`, { cache: "no-store" })
      .then(async (resposta) => {
        const corpo = await resposta.json() as unknown;
        const validado = respostaAnuncioDetalheSchema.safeParse(corpo);
        if (!resposta.ok || !validado.success) {
          const mensagem = typeof corpo === "object" && corpo !== null && "erro" in corpo && typeof corpo.erro === "string" ? corpo.erro : "Não foi possível carregar este anúncio.";
          throw new Error(mensagem);
        }
        if (!validado.data.anuncio.podeEditar) throw new Error(validado.data.anuncio.motivoEdicaoIndisponivel ?? "Este anúncio não pode ser editado.");
        if (ativo) setDetalhe(validado.data);
      })
      .catch((falha: unknown) => { if (ativo) setErro(falha instanceof Error ? falha.message : "Não foi possível carregar este anúncio."); });
    return () => { ativo = false; };
  }, [id]);

  if (erro) return <section className="mx-auto flex w-full max-w-loja flex-col gap-4 px-4 py-8 md:px-6" aria-labelledby="titulo-erro-edicao"><h2 id="titulo-erro-edicao" className="text-h2">Edição indisponível</h2><p role="alert" className="max-w-prose text-sm text-tinta-suave">{erro}</p><Link className="w-fit text-sm font-semibold text-petroleo underline underline-offset-4" href="/conta/anuncios">Voltar para meus anúncios</Link></section>;
  if (!detalhe) return <p role="status" className="mx-auto max-w-loja px-4 py-12 text-sm text-tinta-suave">Carregando anúncio…</p>;

  return <FormularioAnuncio edicao={{ id: detalhe.anuncio.id, rascunho: detalhe.rascunho, fotos: detalhe.fotos }} />;
}
