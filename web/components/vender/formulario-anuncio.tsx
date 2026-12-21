"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, CircleAlert, CloudCheck, Plus, Trash2, Upload, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ConteudoProduto } from "@/components/produto/conteudo-produto";
import { CardProduto } from "@/components/produto/card-produto";
import { GuiaCondicao } from "@/components/produto/guia-condicao";
import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useConta } from "@/lib/conta-cliente";
import { requisitarContaCliente } from "@/lib/api/conta/cliente";
import { rascunhoAnuncioSchema, resultadoPublicacaoSchema, type FotoAnuncioRascunho, type RascunhoAnuncio } from "@/lib/anuncios/contrato";
import { lerFotoLocal, removerFotoLocal, salvarFotoLocal } from "@/lib/anuncios/fotos-locais";
import { CATEGORIAS, CONDICOES } from "@/lib/config";
import { criarEsquemaAnuncioEtiqueta, esquemaAnuncioEtapa1, esquemaAnuncioEtapa2, esquemaAnuncioEtapa4, esquemaAnuncioEtapa5, esquemaAnuncioEtapa6, esquemaAnuncioEtapa7 } from "@/lib/validacao";
import { produtoDaPrevia, type OpcoesPrevia } from "./modelo-previa";

const CHAVE_RASCUNHO = "sebo-rascunho-anuncio-v1";
const ETAPAS = ["Categoria e modelo", "Condição", "Especificações", "Testes", "Fotos", "Preço", "Envio e prévia"] as const;

type EstadoFoto = FotoAnuncioRascunho & {
  arquivo?: File;
  url?: string;
  status: "enviando" | "pronta" | "erro";
  progresso: number;
  erro?: string;
};
type RegrasPublicas = OpcoesPrevia & { publicacaoAtiva: boolean; regrasDisponiveis: boolean; fotosApiDisponiveis: boolean };
type StatusVerificacao = { status: "pendente" | "em_analise" | "aprovado" | "reprovado"; cpfVerificado: boolean };
type EstadoVerificacao = { usuarioId: string; status: StatusVerificacao | null; carregando: boolean };

const categoriasPorNome = new Map(CATEGORIAS.map((categoria) => [categoria.nome, categoria]));
const nomesCategorias = CATEGORIAS.map((categoria) => categoria.nome);

function etapaDaUrl(valor: string | null) {
  const etapa = Number(valor);
  return Number.isInteger(etapa) && etapa >= 1 && etapa <= ETAPAS.length ? etapa : 1;
}

function numeroOpcional(valor: string) {
  if (valor === "") return undefined;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : undefined;
}

function validarFotoReal(bytes: Uint8Array, tipo: string) {
  if (tipo === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (tipo === "image/png") return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  if (tipo === "image/webp") return bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  return false;
}

function uploadFoto(arquivo: File, progresso: (valor: number) => void): Promise<{ fotoId: string }> {
  return new Promise((resolve, reject) => {
    const dados = new FormData();
    dados.append("foto", arquivo, arquivo.name);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/anuncios/fotos");
    xhr.withCredentials = true;
    xhr.upload.onprogress = (evento) => {
      if (evento.lengthComputable) progresso(Math.round((evento.loaded / evento.total) * 100));
    };
    xhr.onload = () => {
      let resposta: unknown;
      try { resposta = JSON.parse(xhr.responseText) as unknown; } catch { reject(new Error("O servidor devolveu uma resposta inválida. Tente enviar a foto novamente.")); return; }
      if (xhr.status < 200 || xhr.status >= 300) {
        const erro = typeof resposta === "object" && resposta !== null && "erro" in resposta && typeof resposta.erro === "string" ? resposta.erro : "Não foi possível verificar a foto. Tente novamente.";
        reject(new Error(erro));
        return;
      }
      if (typeof resposta !== "object" || resposta === null || !("fotoId" in resposta) || typeof resposta.fotoId !== "string") {
        reject(new Error("O servidor não confirmou a foto. Tente novamente."));
        return;
      }
      progresso(100);
      resolve({ fotoId: resposta.fotoId });
    };
    xhr.onerror = () => reject(new Error("A conexão caiu durante o envio. Confira a rede e tente novamente."));
    xhr.onabort = () => reject(new Error("Envio cancelado."));
    xhr.send(dados);
  });
}

function lerResposta<T>(valor: unknown, schema: { safeParse: (entrada: unknown) => { success: boolean; data?: T } }): T | null {
  const parsed = schema.safeParse(valor);
  return parsed.success ? parsed.data ?? null : null;
}

export function FormularioAnuncio() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tituloEtapa = useRef<HTMLHeadingElement>(null);
  const fotoUrls = useRef(new Map<string, string>());
  const usuario = useConta((estado) => estado.usuario);
  const contaCarregada = useConta((estado) => estado.carregado);
  const verificarSessao = useConta((estado) => estado.verificarSessao);
  const [etapa, setEtapa] = useState(() => etapaDaUrl(searchParams.get("etapa")));
  const [rascunho, setRascunho] = useState<RascunhoAnuncio>({ fotos: [], testes: [] });
  const [fotos, setFotos] = useState<EstadoFoto[]>([]);
  const [pronto, setPronto] = useState(false);
  const [salvamento, setSalvamento] = useState<"carregando" | "salvando" | "salvo" | "erro">("carregando");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState("");
  const [categoriaBusca, setCategoriaBusca] = useState("");
  const [regras, setRegras] = useState<RegrasPublicas | null>(null);
  const [estadoVerificacao, setEstadoVerificacao] = useState<EstadoVerificacao | null>(null);
  const [publicando, setPublicando] = useState(false);
  const [resultado, setResultado] = useState<{ status: "publicado" | "em_revisao"; mensagem: string } | null>(null);
  const [previaAberta, setPreviaAberta] = useState(false);
  const [fotosErro, setFotosErro] = useState<string | null>(null);

  const categoria = CATEGORIAS.find((item) => item.slug === rascunho.categoria);
  const etiquetas = rascunho.etiqueta ?? categoria?.etiquetaChaves.map((rotulo) => ({ rotulo, valor: "" }));
  const produto = useMemo(() => produtoDaPrevia({ ...rascunho, fotos: rascunho.fotos }, {
    descontoPix: regras?.descontoPix ?? null,
    parcelas: regras?.parcelas ?? null,
  }), [rascunho, regras]);
  const produtoComFotos = useMemo(() => ({
    ...produto,
    imagens: fotos.filter((foto) => foto.status === "pronta" && foto.url).map((foto) => foto.url!),
    imagensAlt: fotos.filter((foto) => foto.status === "pronta" && foto.url).map((foto) => foto.alt),
    fotosIlustrativas: fotos.every((foto) => foto.status !== "pronta"),
  }), [produto, fotos]);
  const verificacao = estadoVerificacao && usuario && estadoVerificacao.usuarioId === usuario.id ? estadoVerificacao.status : null;
  const verificacaoCarregando = !!usuario && (!estadoVerificacao || estadoVerificacao.usuarioId !== usuario.id || estadoVerificacao.carregando);
  const identidadeAprovada = verificacao?.status === "aprovado" && verificacao.cpfVerificado;

  useEffect(() => {
    void verificarSessao();
    void fetch("/api/anuncios/config", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Regras indisponíveis");
        const dados = await response.json() as RegrasPublicas;
        setRegras(dados);
      })
      .catch(() => setRegras({ publicacaoAtiva: false, regrasDisponiveis: false, fotosApiDisponiveis: false, descontoPix: null, parcelas: null }));
    const urls = fotoUrls.current;
    return () => {
      for (const url of urls.values()) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, [verificarSessao]);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      let dados: RascunhoAnuncio = { fotos: [], testes: [] };
      try {
        const bruto = localStorage.getItem(CHAVE_RASCUNHO);
        if (bruto) {
          const parsed = rascunhoAnuncioSchema.safeParse(JSON.parse(bruto) as unknown);
          if (parsed.success) dados = parsed.data;
        }
      } catch {
        setSalvamento("erro");
      }
      if (!ativo) return;
      setRascunho(dados);
      setCategoriaBusca(CATEGORIAS.find((item) => item.slug === dados.categoria)?.nome ?? "");
      const recuperadas: EstadoFoto[] = [];
      for (const foto of dados.fotos ?? []) {
        try {
          const arquivo = await lerFotoLocal(foto.id);
          if (!ativo) return;
          if (!arquivo) {
            recuperadas.push({ ...foto, status: "erro", progresso: 0, erro: "A foto não está mais neste navegador. Adicione-a novamente." });
            continue;
          }
          const url = URL.createObjectURL(arquivo);
          fotoUrls.current.set(foto.id, url);
          recuperadas.push({ ...foto, arquivo, url, status: "pronta", progresso: 100 });
        } catch {
          recuperadas.push({ ...foto, status: "erro", progresso: 0, erro: "Não foi possível abrir a foto salva. Adicione-a novamente." });
        }
      }
      setFotos(recuperadas);
      setSalvamento("salvo");
      setPronto(true);
    }
    void carregar();
    return () => { ativo = false; };
  }, []);

  useEffect(() => {
    if (!pronto) return;
    const tempo = window.setTimeout(() => {
      setSalvamento("salvando");
      try {
        localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify({ ...rascunho, atualizadoEm: new Date().toISOString() }));
        setSalvamento("salvo");
      } catch {
        setSalvamento("erro");
      }
    }, 300);
    return () => window.clearTimeout(tempo);
  }, [rascunho, pronto]);

  useEffect(() => {
    if (!contaCarregada || !usuario) return;
    let ativo = true;
    void requisitarContaCliente<StatusVerificacao>("/api/conta/verificacao")
      .then((resposta) => { if (ativo) setEstadoVerificacao({ usuarioId: usuario.id, status: resposta, carregando: false }); })
      .catch(() => { if (ativo) setEstadoVerificacao({ usuarioId: usuario.id, status: null, carregando: false }); });
    return () => { ativo = false; };
  }, [contaCarregada, usuario]);

  useEffect(() => {
    if (!pronto) return;
    requestAnimationFrame(() => tituloEtapa.current?.focus());
  }, [etapa, pronto]);

  const mudarEtapa = useCallback((novaEtapa: number) => {
    const segura = Math.min(ETAPAS.length, Math.max(1, novaEtapa));
    setMensagem("");
    setErros({});
    setEtapa(segura);
    router.replace(`/vender/anunciar?etapa=${segura}`, { scroll: false });
  }, [router]);

  function atualizar<K extends keyof RascunhoAnuncio>(chave: K, valor: RascunhoAnuncio[K]) {
    setRascunho((atual) => ({ ...atual, [chave]: valor }));
  }

  function problemasDaEtapa(numero: number) {
    if (numero === 1) return esquemaAnuncioEtapa1.safeParse({ categoria: rascunho.categoria, marca: rascunho.marca ?? "", modelo: rascunho.modelo ?? "" });
    if (numero === 2) return esquemaAnuncioEtapa2.safeParse({ condicao: rascunho.condicao });
    if (numero === 3) {
      if (!categoria) return esquemaAnuncioEtapa1.safeParse({ categoria: undefined, marca: rascunho.marca ?? "", modelo: rascunho.modelo ?? "" });
      return criarEsquemaAnuncioEtiqueta(categoria.etiquetaChaves).safeParse({ etiqueta: etiquetas });
    }
    if (numero === 4) return esquemaAnuncioEtapa4.safeParse({ testes: rascunho.testes ?? [] });
    if (numero === 5) {
      const resposta = esquemaAnuncioEtapa5.safeParse({ fotos: rascunho.fotos ?? [] });
      const enviosPendentes = fotos.some((foto) => foto.status !== "pronta");
      if (enviosPendentes && resposta.success) return { success: false as const, error: { issues: [{ path: ["fotos"], message: "Aguarde a confirmação de todas as fotos antes de continuar." }] } };
      return resposta;
    }
    if (numero === 6) return esquemaAnuncioEtapa6.safeParse({ preco: rascunho.preco, precoNovo: rascunho.precoNovo });
    return esquemaAnuncioEtapa7.safeParse({ pesoKg: rascunho.pesoKg, larguraCm: rascunho.larguraCm, alturaCm: rascunho.alturaCm, profundidadeCm: rascunho.profundidadeCm });
  }

  function avancar() {
    const validacao = problemasDaEtapa(etapa);
    if (!validacao.success) {
      const novosErros: Record<string, string> = {};
      for (const issue of validacao.error.issues) {
        const chave = String(issue.path[0] ?? "formulario");
        novosErros[chave] ??= issue.message;
      }
      setErros(novosErros);
      setMensagem("Revise os campos indicados antes de continuar.");
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      return;
    }
    if (etapa === 4 && rascunho.testes?.length) setRascunho((atual) => ({ ...atual, testes: atual.testes?.filter((teste) => teste.nome.trim()) }));
    mudarEtapa(etapa + 1);
  }

  function salvarAgora() {
    try {
      localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify({ ...rascunho, atualizadoEm: new Date().toISOString() }));
      setSalvamento("salvo");
      toast.success("Rascunho salvo neste navegador.");
    } catch {
      setSalvamento("erro");
      toast.error("Não foi possível salvar. Confira o espaço disponível no navegador.");
    }
  }

  function atualizarFoto(id: string, alteracoes: Partial<EstadoFoto>) {
    setFotos((atual) => atual.map((foto) => foto.id === id ? { ...foto, ...alteracoes } : foto));
    if (alteracoes.alt === undefined) return;
    setRascunho((atual) => ({ ...atual, fotos: (atual.fotos ?? []).map((foto) => foto.id === id ? { ...foto, alt: alteracoes.alt! } : foto) }));
  }

  async function enviarArquivo(arquivo: File, idTemporario: string, alt: string) {
    try {
      if (arquivo.size < 1 || arquivo.size > 12 * 1024 * 1024) throw new Error("Cada foto precisa ter até 12 MB.");
      if (!["image/jpeg", "image/png", "image/webp"].includes(arquivo.type)) throw new Error("Use uma foto JPG, PNG ou WebP.");
      const bytes = new Uint8Array(await arquivo.slice(0, 16).arrayBuffer());
      if (!validarFotoReal(bytes, arquivo.type)) throw new Error("O conteúdo do arquivo não corresponde ao tipo de imagem informado.");
      if (!regras?.fotosApiDisponiveis) {
        await salvarFotoLocal(idTemporario, arquivo);
        const foto = { id: idTemporario, nome: arquivo.name, alt, tamanho: arquivo.size } satisfies FotoAnuncioRascunho;
        const url = fotoUrls.current.get(idTemporario);
        setFotos((atual) => atual.map((item) => item.id === idTemporario ? { ...foto, arquivo, url, status: "pronta", progresso: 100 } : item));
        setRascunho((atual) => ({ ...atual, fotos: (atual.fotos ?? []).map((item) => item.id === idTemporario ? foto : item) }));
        setFotosErro(null);
        return;
      }
      const resposta = await uploadFoto(arquivo, (progresso) => atualizarFoto(idTemporario, { progresso }));
      await salvarFotoLocal(resposta.fotoId, arquivo);
      const url = fotoUrls.current.get(idTemporario);
      fotoUrls.current.delete(idTemporario);
      if (url) fotoUrls.current.set(resposta.fotoId, url);
      const foto = { id: resposta.fotoId, nome: arquivo.name, alt, tamanho: arquivo.size } satisfies FotoAnuncioRascunho;
      setFotos((atual) => atual.map((item) => item.id === idTemporario ? { ...foto, arquivo, url, status: "pronta", progresso: 100 } : item));
      setRascunho((atual) => ({ ...atual, fotos: (atual.fotos ?? []).map((item) => item.id === idTemporario ? foto : item) }));
      setFotosErro(null);
    } catch (erro) {
      const texto = erro instanceof Error ? erro.message : "Não foi possível enviar a foto. Tente novamente.";
      atualizarFoto(idTemporario, { status: "erro", erro: texto });
      setFotosErro(texto);
    }
  }

  async function adicionarFotos(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    const selecionados = Array.from(arquivos).slice(0, Math.max(0, 8 - fotos.length));
    if (selecionados.length < arquivos.length) setFotosErro("O limite é de 8 fotos por anúncio.");
    for (const arquivo of selecionados) {
      const id = crypto.randomUUID();
      const url = URL.createObjectURL(arquivo);
      fotoUrls.current.set(id, url);
      const alt = `${rascunho.marca || "Peça de hardware"} ${rascunho.modelo || "vista de frente"}`.trim();
      const foto = { id, nome: arquivo.name, alt, tamanho: arquivo.size, arquivo, url, status: "enviando" as const, progresso: 0 };
      setFotos((atual) => [...atual, foto]);
      setRascunho((atual) => ({ ...atual, fotos: [...(atual.fotos ?? []), { id, nome: arquivo.name, alt, tamanho: arquivo.size }] }));
      await enviarArquivo(arquivo, id, alt);
    }
  }

  function removerFoto(foto: EstadoFoto) {
    const indice = fotos.findIndex((item) => item.id === foto.id);
    setFotos((atual) => atual.filter((item) => item.id !== foto.id));
    setRascunho((atual) => ({ ...atual, fotos: (atual.fotos ?? []).filter((item) => item.id !== foto.id) }));
    void removerFotoLocal(foto.id).catch(() => undefined);
    if (foto.url) {
      URL.revokeObjectURL(foto.url);
      fotoUrls.current.delete(foto.id);
    }
    toast("Foto removida.", {
      action: {
        label: "Desfazer",
        onClick: () => {
          setFotos((atual) => {
            const novo = [...atual];
            novo.splice(Math.min(indice, novo.length), 0, foto);
            return novo;
          });
          setRascunho((atual) => {
            const novo = [...(atual.fotos ?? [])];
            novo.splice(Math.min(indice, novo.length), 0, { id: foto.id, nome: foto.nome, alt: foto.alt, tamanho: foto.tamanho });
            return { ...atual, fotos: novo };
          });
          if (foto.arquivo) void salvarFotoLocal(foto.id, foto.arquivo);
          if (foto.url) fotoUrls.current.set(foto.id, foto.url);
        },
      },
    });
  }

  function moverFoto(indice: number, deslocamento: -1 | 1) {
    const destino = indice + deslocamento;
    if (destino < 0 || destino >= fotos.length) return;
    const novaOrdem = [...fotos];
    [novaOrdem[indice], novaOrdem[destino]] = [novaOrdem[destino], novaOrdem[indice]];
    setFotos(novaOrdem);
    setRascunho((atual) => ({ ...atual, fotos: novaOrdem.map(({ id, nome, alt, tamanho }) => ({ id, nome, alt, tamanho })) }));
  }

  function atualizarAlt(id: string, alt: string) {
    atualizarFoto(id, { alt });
  }

  async function publicar() {
    for (let numero = 1; numero <= ETAPAS.length; numero++) {
      const validacao = problemasDaEtapa(numero);
      if (!validacao.success) {
        mudarEtapa(numero);
        const novosErros: Record<string, string> = {};
        for (const issue of validacao.error.issues) novosErros[String(issue.path[0] ?? "formulario")] ??= issue.message;
        setErros(novosErros);
        setMensagem("Revise esta etapa antes de publicar.");
        return;
      }
    }
    if (!usuario) {
      router.push(`/entrar?volta=${encodeURIComponent("/vender/anunciar?etapa=7")}`);
      return;
    }
    if (!identidadeAprovada) {
      router.push("/conta/verificacao?volta=%2Fvender%2Fanunciar%3Fetapa%3D7");
      return;
    }
    setPublicando(true);
    setMensagem("");
    try {
      const resposta = await requisitarContaCliente<unknown>("/api/anuncios/publicar", { metodo: "POST", corpo: rascunho });
      const publicada = lerResposta(resposta, resultadoPublicacaoSchema);
      if (!publicada) throw new Error("A resposta da publicação estava incompleta. O rascunho continua salvo.");
      setResultado(publicada);
      setMensagem(publicada.mensagem);
      if (publicada.status === "publicado") toast.success("Anúncio publicado.");
    } catch (erro) {
      setMensagem(erro instanceof Error ? erro.message : "Não foi possível enviar o anúncio. O rascunho continua salvo.");
    } finally {
      setPublicando(false);
    }
  }

  if (!pronto) return <p role="status" className="mx-auto max-w-loja px-4 py-12 text-sm text-tinta-suave">Carregando seu rascunho…</p>;

  const categoriaAtual = CATEGORIAS.find((item) => item.slug === rascunho.categoria);
  const categoriaNome = categoriaAtual?.nome ?? "";
  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-8 px-4 py-6 md:px-6 md:py-10">
      <header className="flex flex-col gap-3">
        <Link href="/vender" className="inline-flex w-fit items-center gap-2 text-sm text-tinta-suave underline-offset-4 hover:underline"><ArrowLeft aria-hidden className="size-4" /> Voltar para Vender</Link>
        <h1 className="text-h1 text-pretty">Anuncie sua peça</h1>
        <p className="max-w-[60ch] text-tinta-suave">Preencha uma etapa por vez. O rascunho fica neste navegador e você pode retomar depois.</p>
      </header>

      <section aria-labelledby="titulo-etapa" className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-sm text-tinta-suave">Etapa {etapa} de {ETAPAS.length}</p>
              <h2 ref={tituloEtapa} id="titulo-etapa" tabIndex={-1} className="text-h2 outline-none focus-visible:ring-2 focus-visible:ring-ring/50">{ETAPAS[etapa - 1]}</h2>
            </div>
            <span aria-live="polite" className="flex items-center gap-1.5 text-sm text-tinta-suave">
              {salvamento === "salvo" ? <><CloudCheck aria-hidden className="size-4 text-sucesso" /> Rascunho salvo</> : salvamento === "salvando" ? "Salvando…" : salvamento === "erro" ? "Não foi possível salvar" : "Carregando rascunho…"}
            </span>
          </div>
          <Progress value={(etapa / ETAPAS.length) * 100} aria-label={`Etapa ${etapa} de ${ETAPAS.length}`} className="gap-0">
            <ProgressLabel className="sr-only">Progresso do anúncio</ProgressLabel>
            <ProgressValue className="sr-only" />
          </Progress>
        </div>

        <div className="flex flex-col gap-6">
          {etapa === 1 ? (
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="anuncio-categoria">Categoria</FieldLabel>
                <Combobox
                  items={nomesCategorias}
                  value={categoriaNome || null}
                  inputValue={categoriaBusca}
                  onInputValueChange={setCategoriaBusca}
                  onValueChange={(valor) => {
                    const nova = categoriasPorNome.get(String(valor));
                    if (!nova) return;
                    atualizar("categoria", nova.slug);
                    atualizar("etiqueta", nova.etiquetaChaves.map((rotulo) => ({ rotulo, valor: "" })) as RascunhoAnuncio["etiqueta"]);
                    setCategoriaBusca(nova.nome);
                    setErros((atual) => ({ ...atual, categoria: "" }));
                  }}
                >
                  <ComboboxInput id="anuncio-categoria" name="categoria" aria-invalid={!!erros.categoria} placeholder="Escolha uma categoria…" autoComplete="off" className="h-11 w-full" />
                  <ComboboxContent>
                    <ComboboxList>{(nome: string) => <ComboboxItem key={nome} value={nome}>{nome}</ComboboxItem>}</ComboboxList>
                    <ComboboxEmpty>Nenhuma categoria encontrada.</ComboboxEmpty>
                  </ComboboxContent>
                </Combobox>
                <FieldError>{erros.categoria}</FieldError>
              </Field>
              <Field>
                <FieldLabel htmlFor="anuncio-marca">Marca</FieldLabel>
                <Input id="anuncio-marca" name="marca" autoComplete="off" maxLength={80} placeholder="Ex.: NVIDIA…" value={rascunho.marca ?? ""} aria-invalid={!!erros.marca} onChange={(evento) => {
                  atualizar("marca", evento.target.value);
                  setErros((atual) => ({ ...atual, marca: "" }));
                }} />
                <FieldError>{erros.marca}</FieldError>
              </Field>
              <Field>
                <FieldLabel htmlFor="anuncio-modelo">Modelo</FieldLabel>
                <Input id="anuncio-modelo" name="modelo" autoComplete="off" maxLength={140} placeholder="Ex.: GeForce RTX 3060 Dual…" value={rascunho.modelo ?? ""} aria-invalid={!!erros.modelo} onChange={(evento) => {
                  atualizar("modelo", evento.target.value);
                  setErros((atual) => ({ ...atual, modelo: "" }));
                }} />
                <FieldError>{erros.modelo}</FieldError>
              </Field>
            </FieldGroup>
          ) : null}

          {etapa === 2 ? (
            <FieldSet>
              <FieldLegend>Qual é a condição da peça?</FieldLegend>
              <FieldDescription>Escolha o nível que melhor descreve o estado visual e o funcionamento.</FieldDescription>
              <RadioGroup
                aria-label="Condição da peça"
                value={rascunho.condicao ?? null}
                aria-invalid={!!erros.condicao}
                onValueChange={(valor) => atualizar("condicao", valor as RascunhoAnuncio["condicao"])}
                className="gap-2"
              >
                {(Object.keys(CONDICOES) as (keyof typeof CONDICOES)[]).map((valor) => (
                  <FieldLabel key={valor} htmlFor={`condicao-${valor}`} className="flex-row items-start gap-3 rounded-xl border border-border p-4">
                    <RadioGroupItem id={`condicao-${valor}`} value={valor} className="mt-1" />
                    <FieldContent>
                      <FieldTitle>{CONDICOES[valor].nome}</FieldTitle>
                      <FieldDescription>{CONDICOES[valor].descricao}</FieldDescription>
                    </FieldContent>
                  </FieldLabel>
                ))}
              </RadioGroup>
              <div className="flex flex-wrap items-center gap-2 text-sm text-tinta-suave"><span>Guia de condição:</span><GuiaCondicao condicao={rascunho.condicao ?? "bom"} /></div>
              <FieldError>{erros.condicao}</FieldError>
            </FieldSet>
          ) : null}

          {etapa === 3 ? (
            <FieldGroup>
              <p className="max-w-[60ch] text-sm text-tinta-suave">A etiqueta usa as 3 especificações principais desta categoria: {categoriaAtual?.nome}.</p>
              {categoriaAtual?.etiquetaChaves.map((rotulo, indice) => (
                <Field key={rotulo}>
                  <FieldLabel htmlFor={`anuncio-spec-${indice}`}>{rotulo}</FieldLabel>
                  <Input id={`anuncio-spec-${indice}`} name={`especificacao-${indice + 1}`} autoComplete="off" maxLength={80} placeholder={`Informe ${rotulo.toLowerCase()}…`} value={etiquetas?.[indice]?.valor ?? ""} aria-invalid={!!erros.etiqueta} onChange={(evento) => {
                    const nova = (etiquetas ?? categoriaAtual.etiquetaChaves.map((chave) => ({ rotulo: chave, valor: "" }))).map((item, posicao) => posicao === indice ? { rotulo: item.rotulo, valor: evento.target.value } : item) as RascunhoAnuncio["etiqueta"];
                    atualizar("etiqueta", nova);
                  }} />
                  {indice === 0 ? <FieldError>{erros.etiqueta}</FieldError> : null}
                </Field>
              ))}
            </FieldGroup>
          ) : null}

          {etapa === 4 ? (
            <FieldGroup>
              <p className="max-w-[60ch] text-sm text-tinta-suave">Declare o que você conferiu. Um resultado de atenção também pode aparecer no anúncio.</p>
              {(rascunho.testes?.length ? rascunho.testes : [{ nome: "", resultado: "" as const, detalhe: "" }]).map((teste, indice) => (
                <section key={indice} className="flex flex-col gap-4 rounded-xl border border-border p-4" aria-label={`Teste ${indice + 1}`}>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold">Teste {indice + 1}</h3>
                    {rascunho.testes && rascunho.testes.length > 1 ? <Button type="button" size="sm" variant="ghost" aria-label={`Remover teste ${indice + 1}`} onClick={() => atualizar("testes", rascunho.testes?.filter((_, posicao) => posicao !== indice))}><Trash2 aria-hidden />Remover</Button> : null}
                  </div>
                  <Field>
                    <FieldLabel htmlFor={`teste-nome-${indice}`}>O que você testou?</FieldLabel>
                    <Input id={`teste-nome-${indice}`} name={`teste-${indice + 1}`} autoComplete="off" maxLength={80} placeholder="Ex.: Inicialização e saída de vídeo…" value={teste.nome} aria-invalid={!!erros.testes} onChange={(evento) => {
                      const linhas = [...(rascunho.testes?.length ? rascunho.testes : [{ nome: "", resultado: "" as const, detalhe: "" }])];
                      linhas[indice] = { ...linhas[indice], nome: evento.target.value };
                      atualizar("testes", linhas);
                      setErros((atual) => ({ ...atual, testes: "" }));
                    }} />
                  </Field>
                  <FieldSet>
                    <FieldLegend>Resultado</FieldLegend>
                    <RadioGroup aria-label={`Resultado do teste ${indice + 1}`} value={teste.resultado || null} onValueChange={(valor) => {
                      const linhas = [...(rascunho.testes?.length ? rascunho.testes : [{ nome: "", resultado: "" as const, detalhe: "" }])];
                      linhas[indice] = { ...linhas[indice], resultado: valor as "aprovado" | "atencao" };
                      atualizar("testes", linhas);
                      setErros((atual) => ({ ...atual, testes: "" }));
                    }} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <FieldLabel htmlFor={`teste-aprovado-${indice}`} className="flex-row items-center gap-3 rounded-lg border border-border p-3"><RadioGroupItem id={`teste-aprovado-${indice}`} value="aprovado" /><FieldContent><FieldTitle>Aprovado</FieldTitle><FieldDescription>Funcionou como esperado.</FieldDescription></FieldContent></FieldLabel>
                      <FieldLabel htmlFor={`teste-atencao-${indice}`} className="flex-row items-center gap-3 rounded-lg border border-border p-3"><RadioGroupItem id={`teste-atencao-${indice}`} value="atencao" /><FieldContent><FieldTitle>Atenção</FieldTitle><FieldDescription>Há uma limitação ou falha.</FieldDescription></FieldContent></FieldLabel>
                    </RadioGroup>
                  </FieldSet>
                  <Field>
                    <FieldLabel htmlFor={`teste-detalhe-${indice}`}>Detalhe</FieldLabel>
                    <Textarea id={`teste-detalhe-${indice}`} name={`detalhe-teste-${indice + 1}`} maxLength={240} rows={3} placeholder="Conte o que você observou…" value={teste.detalhe} onChange={(evento) => {
                      const linhas = [...(rascunho.testes?.length ? rascunho.testes : [{ nome: "", resultado: "" as const, detalhe: "" }])];
                      linhas[indice] = { ...linhas[indice], detalhe: evento.target.value };
                      atualizar("testes", linhas);
                      setErros((atual) => ({ ...atual, testes: "" }));
                    }} />
                  </Field>
                </section>
              ))}
              {erros.testes ? <FieldError>{erros.testes}</FieldError> : null}
              {(rascunho.testes?.length ?? 0) < 10 ? <Button type="button" variant="outline" className="self-start" onClick={() => atualizar("testes", [...(rascunho.testes ?? []), { nome: "", resultado: "", detalhe: "" }])}><Plus aria-hidden />Adicionar outro teste</Button> : null}
            </FieldGroup>
          ) : null}

          {etapa === 5 ? (
            <FieldGroup>
              <div>
                <FieldLabel htmlFor="anuncio-fotos">Fotos da peça</FieldLabel>
              <p id="anuncio-fotos-ajuda" className="mt-1 text-sm text-tinta-suave">JPG, PNG ou WebP, até 12 MB cada. As imagens ficam neste navegador; o envio à API ainda não está conectado.</p>
              </div>
              <Input id="anuncio-fotos" name="fotos" type="file" accept="image/jpeg,image/png,image/webp" multiple aria-describedby="anuncio-fotos-ajuda anuncio-fotos-erro" onChange={(evento) => {
                void adicionarFotos(evento.currentTarget.files);
                evento.currentTarget.value = "";
              }} />
              {fotosErro || erros.fotos ? <FieldError id="anuncio-fotos-erro">{fotosErro ?? erros.fotos}</FieldError> : null}
              {fotos.length ? (
                <ol className="flex flex-col gap-3" aria-label="Ordem das fotos do anúncio">
                  {fotos.map((foto, indice) => (
                    <li key={foto.id} className="grid min-w-0 gap-3 rounded-xl border border-border p-3 sm:grid-cols-[6rem_minmax(0,1fr)] sm:items-start">
                      <div className="relative aspect-square overflow-hidden rounded-lg bg-creme-escuro">
                        {foto.url ? <Image src={foto.url} alt={foto.alt} fill unoptimized sizes="96px" className="object-cover" /> : <Upload aria-hidden className="absolute inset-0 m-auto size-6 text-petroleo" />}
                      </div>
                      <div className="flex min-w-0 flex-col gap-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0"><p className="break-words font-semibold">Foto {indice + 1} <span className="text-sm font-normal text-tinta-suave">· {foto.nome}</span></p><p className="text-xs text-tinta-suave">{(foto.tamanho / (1024 * 1024)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB</p></div>
                          <div className="flex flex-wrap gap-1">
                            <Button type="button" variant="outline" size="sm" disabled={indice === 0} aria-label={`Mover foto ${indice + 1} para cima`} onClick={() => moverFoto(indice, -1)}>Subir</Button>
                            <Button type="button" variant="outline" size="sm" disabled={indice === fotos.length - 1} aria-label={`Mover foto ${indice + 1} para baixo`} onClick={() => moverFoto(indice, 1)}>Descer</Button>
                            <Button type="button" variant="ghost" size="icon-sm" disabled={foto.status === "enviando"} aria-label={`Remover foto ${indice + 1}`} onClick={() => removerFoto(foto)}><X aria-hidden /></Button>
                          </div>
                        </div>
                        <Field>
                          <FieldLabel htmlFor={`foto-alt-${foto.id}`}>Texto alternativo</FieldLabel>
                          <Input id={`foto-alt-${foto.id}`} name={`foto-alt-${indice + 1}`} maxLength={180} placeholder="Descreva o que aparece na foto…" value={foto.alt} aria-invalid={!!erros.fotos && foto.alt.trim().length < 8} onChange={(evento) => atualizarAlt(foto.id, evento.target.value)} />
                        </Field>
                        {foto.status === "enviando" ? <Progress value={foto.progresso} aria-label={`Envio da foto ${indice + 1}`}><ProgressLabel className="sr-only">Enviando foto {indice + 1}</ProgressLabel><ProgressValue className="sr-only" /></Progress> : null}
                        <p role="status" className="text-sm text-tinta-suave">{foto.status === "pronta" ? "Foto verificada e guardada no rascunho local." : foto.status === "enviando" ? `Verificando foto… ${foto.progresso}%` : foto.erro ?? "A foto precisa ser enviada novamente."}</p>
                        {foto.status === "erro" && foto.arquivo ? <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => void enviarArquivo(foto.arquivo!, foto.id, foto.alt)}>Tentar enviar de novo</Button> : null}
                      </div>
                    </li>
                  ))}
                </ol>
              ) : <p className="rounded-xl border border-dashed border-border p-5 text-sm text-tinta-suave">Nenhuma foto adicionada.</p>}
            </FieldGroup>
          ) : null}

          {etapa === 6 ? (
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="anuncio-preco">Preço que você pede</FieldLabel>
                <InputGroup className="h-11"><InputGroupInput id="anuncio-preco" name="preco" type="number" inputMode="decimal" min="0.01" step="0.01" autoComplete="off" placeholder="0,00" value={rascunho.preco ?? ""} aria-invalid={!!erros.preco} onChange={(evento) => atualizar("preco", numeroOpcional(evento.target.value))} /><InputGroupAddon align="inline-end"><InputGroupText>R$</InputGroupText></InputGroupAddon></InputGroup>
                <FieldError>{erros.preco}</FieldError>
              </Field>
              <Field>
                <FieldLabel htmlFor="anuncio-preco-novo">Preço de uma peça nova equivalente</FieldLabel>
                <InputGroup className="h-11"><InputGroupInput id="anuncio-preco-novo" name="precoNovo" type="number" inputMode="decimal" min="0.01" step="0.01" autoComplete="off" placeholder="0,00" value={rascunho.precoNovo ?? ""} aria-invalid={!!erros.precoNovo} onChange={(evento) => atualizar("precoNovo", numeroOpcional(evento.target.value))} /><InputGroupAddon align="inline-end"><InputGroupText>R$</InputGroupText></InputGroupAddon></InputGroup>
                <FieldError>{erros.precoNovo}</FieldError>
              </Field>
              <p className="max-w-[60ch] text-sm text-tinta-suave">A prévia calcula o desconto Pix somente se a regra estiver disponível pela API.</p>
            </FieldGroup>
          ) : null}

          {etapa === 7 ? (
            <FieldGroup>
              <p className="max-w-[60ch] text-sm text-tinta-suave">Informe as medidas da peça embalada para o cálculo de envio. Depois confira o card e a página completa.</p>
              <Field>
                <FieldLabel htmlFor="anuncio-peso">Peso</FieldLabel>
                <InputGroup className="h-11"><InputGroupInput id="anuncio-peso" name="pesoKg" type="number" inputMode="decimal" min="0.01" max="50" step="0.01" placeholder="0,00" value={rascunho.pesoKg ?? ""} aria-invalid={!!erros.pesoKg} onChange={(evento) => atualizar("pesoKg", numeroOpcional(evento.target.value))} /><InputGroupAddon align="inline-end"><InputGroupText>kg</InputGroupText></InputGroupAddon></InputGroup><FieldError>{erros.pesoKg}</FieldError>
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                {([["larguraCm", "Largura"], ["alturaCm", "Altura"], ["profundidadeCm", "Profundidade"]] as const).map(([chave, rotulo]) => (
                  <Field key={chave}>
                    <FieldLabel htmlFor={`anuncio-${chave}`}>{rotulo}</FieldLabel>
                    <InputGroup className="h-11"><InputGroupInput id={`anuncio-${chave}`} name={chave} type="number" inputMode="decimal" min="0.1" max="200" step="0.1" placeholder="0" value={rascunho[chave] ?? ""} aria-invalid={!!erros[chave]} onChange={(evento) => atualizar(chave, numeroOpcional(evento.target.value))} /><InputGroupAddon align="inline-end"><InputGroupText>cm</InputGroupText></InputGroupAddon></InputGroup><FieldError>{erros[chave]}</FieldError>
                  </Field>
                ))}
              </div>
              <section aria-labelledby="titulo-previa" className="flex flex-col gap-4 border-t border-border pt-6">
                <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 id="titulo-previa" className="text-h3">Prévia do anúncio</h3><p className="mt-1 text-sm text-tinta-suave">O mesmo card e conteúdo usados na página de produto.</p></div><Button type="button" variant="outline" onClick={() => setPreviaAberta(true)}>Ver página completa <ArrowRight aria-hidden /></Button></div>
                <div className="max-w-xs"><CardProduto produto={produtoComFotos} interativo={false} /></div>
              </section>
              <Dialog open={previaAberta} onOpenChange={setPreviaAberta}>
                <DialogContent className="max-h-[90dvh] max-w-5xl overflow-y-auto overscroll-contain">
                  <DialogHeader><DialogTitle>Prévia da página do produto</DialogTitle><DialogDescription>Prévia do seu rascunho. Compra e denúncia não estão disponíveis.</DialogDescription></DialogHeader>
                  <ConteudoProduto produto={produtoComFotos} prazoContestacaoDias={0} previsualizacao />
                </DialogContent>
              </Dialog>
            </FieldGroup>
          ) : null}
        </div>

        {mensagem ? <p role="alert" className="flex items-start gap-2 rounded-lg border border-border bg-papel-escuro p-3 text-sm"><CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />{mensagem}</p> : null}

        <footer className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row">
            {etapa > 1 ? <Button type="button" variant="outline" onClick={() => mudarEtapa(etapa - 1)}><ArrowLeft aria-hidden /> Voltar etapa</Button> : <Button type="button" variant="outline" render={<Link href="/vender" />}><ArrowLeft aria-hidden /> Página Vender</Button>}
            <Button type="button" variant="ghost" onClick={salvarAgora}>Salvar rascunho</Button>
          </div>
          {etapa < ETAPAS.length ? <Button type="button" onClick={avancar}>Continuar <ArrowRight aria-hidden /></Button> : (
            <div className="flex flex-col items-stretch gap-3 sm:items-end">
              {resultado ? <p role="status" className="max-w-[45ch] text-sm text-tinta-suave">{resultado.status === "em_revisao" ? "Seu anúncio está em revisão. Você verá o resultado na área do vendedor quando esse fluxo estiver disponível." : "Seu anúncio foi publicado."}</p> : null}
              {!regras?.publicacaoAtiva ? <p role="status" className="max-w-[45ch] text-sm text-tinta-suave">A publicação está desligada por configuração. Seu rascunho permanece neste navegador.</p> : !usuario ? <p className="max-w-[45ch] text-sm text-tinta-suave">Entre na sua conta para publicar. O rascunho não exige login.</p> : verificacaoCarregando ? <p role="status" className="text-sm text-tinta-suave">Conferindo sua identidade…</p> : !identidadeAprovada ? <p className="max-w-[45ch] text-sm text-tinta-suave">A identidade precisa estar aprovada para publicar. Você pode salvar o rascunho e concluir a verificação depois.</p> : null}
              <Button type="button" disabled={publicando || !regras?.publicacaoAtiva || (!!usuario && (verificacaoCarregando || !identidadeAprovada))} onClick={() => void publicar()}>
                {publicando ? "Enviando…" : resultado?.status === "em_revisao" ? "Enviar outro anúncio" : "Publicar anúncio"}
              </Button>
              {regras?.publicacaoAtiva && !usuario ? <Button type="button" variant="outline" render={<Link href={`/entrar?volta=${encodeURIComponent("/vender/anunciar?etapa=7")}`} />}>Entrar para publicar</Button> : null}
              {regras?.publicacaoAtiva && usuario && !verificacaoCarregando && !identidadeAprovada ? <Button type="button" variant="outline" render={<Link href="/conta/verificacao?volta=%2Fvender%2Fanunciar%3Fetapa%3D7" />}>Verificar identidade</Button> : null}
            </div>
          )}
        </footer>
      </section>
    </div>
  );
}
