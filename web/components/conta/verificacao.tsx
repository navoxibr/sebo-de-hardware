"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Texto } from "@/components/ui/campo-texto";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { BloqueioVerificacao } from "@/components/conta/bloqueio-verificacao";
import { requisitarContaCliente } from "@/lib/api/conta/cliente";
import type { TipoDocumentoVerificacao, StatusVerificacao } from "@/lib/api/conta/contrato";
import { useConta } from "@/lib/conta-cliente";
import { formatarCpf, mascararCpf } from "@/lib/format";

type EstadoVerificacao = {
  status: StatusVerificacao;
  motivo: string | null;
  documentos: { documento: boolean; selfie: boolean };
  cpfVerificado: boolean;
};

type TipoArquivo = TipoDocumentoVerificacao;

const TIPOS: TipoArquivo[] = ["documento", "selfie"];
const MAXIMO_BYTES = 10 * 1024 * 1024;
const ROTULOS: Record<TipoArquivo, string> = { documento: "Documento de identidade", selfie: "Selfie" };
const ACEITOS: Record<TipoArquivo, string[]> = {
  documento: ["application/pdf", "image/jpeg", "image/png"],
  selfie: ["image/jpeg", "image/png"],
};

function rotuloStatus(status: StatusVerificacao): string {
  return {
    pendente: "Pendente",
    em_analise: "Em análise",
    aprovado: "Aprovado",
    reprovado: "Reprovado",
  }[status];
}

async function lerResposta<T>(resposta: Response): Promise<T> {
  const dados = await resposta.json().catch(() => null) as { erro?: string } | null;
  if (!resposta.ok) throw new Error(dados?.erro ?? "Não foi possível concluir o envio. Tente novamente.");
  return dados as T;
}

function enviarArquivo(url: string, arquivo: File, atualizarProgresso: (percentual: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const destino = new URL(url, window.location.origin);
    const requisicao = new XMLHttpRequest();
    requisicao.open("PUT", destino.toString());
    requisicao.setRequestHeader("Content-Type", arquivo.type);
    requisicao.withCredentials = destino.origin === window.location.origin;
    requisicao.upload.onprogress = (evento) => {
      if (evento.lengthComputable) atualizarProgresso(Math.round((evento.loaded / evento.total) * 100));
    };
    requisicao.onload = () => {
      if (requisicao.status >= 200 && requisicao.status < 300) {
        atualizarProgresso(100);
        resolve();
        return;
      }
      let mensagem = "O envio falhou. Confira sua conexão e tente novamente.";
      try {
        const dados = JSON.parse(requisicao.responseText) as { erro?: string };
        if (dados.erro) mensagem = dados.erro;
      } catch {
        // A URL assinada pode responder sem JSON; não registra o corpo nem o nome do arquivo.
      }
      reject(new Error(mensagem));
    };
    requisicao.onerror = () => reject(new Error("A conexão caiu durante o envio. Tente novamente."));
    requisicao.onabort = () => reject(new Error("O envio foi interrompido. Tente novamente."));
    requisicao.send(arquivo);
  });
}

export function VerificacaoConta() {
  const usuario = useConta((estado) => estado.usuario);
  const [verificacao, setVerificacao] = useState<EstadoVerificacao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string>();
  const [arquivos, setArquivos] = useState<Record<TipoArquivo, File | null>>({ documento: null, selfie: null });
  const [errosArquivo, setErrosArquivo] = useState<Partial<Record<TipoArquivo, string>>>({});
  const [progresso, setProgresso] = useState<Partial<Record<TipoArquivo, number>>>({});
  const camposArquivo = useRef<Record<TipoArquivo, HTMLInputElement | null>>({ documento: null, selfie: null });

  const aplicarVerificacao = useCallback((dados: EstadoVerificacao) => {
    setVerificacao(dados);
    if (dados.cpfVerificado && usuario?.cpf && !usuario.cpfVerificado) {
      useConta.setState({ usuario: { ...usuario, cpf: mascararCpf(usuario.cpf), cpfVerificado: true } });
    }
  }, [usuario]);

  const carregar = useCallback(async () => {
    try {
      const resposta = await fetch("/api/conta/verificacao", { cache: "no-store", credentials: "same-origin" });
      aplicarVerificacao(await lerResposta<EstadoVerificacao>(resposta));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível carregar sua verificação.");
    } finally {
      setCarregando(false);
    }
  }, [aplicarVerificacao]);

  useEffect(() => {
    let ativo = true;
    const agendado = window.setTimeout(() => { if (ativo) void carregar(); }, 0);
    return () => { ativo = false; window.clearTimeout(agendado); };
  }, [carregar]);

  function escolherArquivo(tipo: TipoArquivo, arquivo: File | undefined) {
    setErro(undefined);
    setErrosArquivo((anterior) => ({ ...anterior, [tipo]: undefined }));
    if (!arquivo) {
      setArquivos((anterior) => ({ ...anterior, [tipo]: null }));
      return;
    }
    if (!ACEITOS[tipo].includes(arquivo.type)) {
      setArquivos((anterior) => ({ ...anterior, [tipo]: null }));
      setErrosArquivo((anterior) => ({ ...anterior, [tipo]: tipo === "selfie" ? "Escolha uma imagem JPG ou PNG." : "Escolha um PDF, JPG ou PNG." }));
      if (camposArquivo.current[tipo]) camposArquivo.current[tipo]!.value = "";
      return;
    }
    if (arquivo.size <= 0 || arquivo.size > MAXIMO_BYTES) {
      setArquivos((anterior) => ({ ...anterior, [tipo]: null }));
      setErrosArquivo((anterior) => ({ ...anterior, [tipo]: "O arquivo precisa ter até 10 MB." }));
      if (camposArquivo.current[tipo]) camposArquivo.current[tipo]!.value = "";
      return;
    }
    setArquivos((anterior) => ({ ...anterior, [tipo]: arquivo }));
  }

  async function enviarParaAnalise() {
    if (!verificacao || enviando) return;
    const reenvio = verificacao.status === "reprovado";
    if (reenvio && TIPOS.some((tipo) => !arquivos[tipo])) {
      setErro("Para reenviar a verificação, escolha um documento e uma selfie novos.");
      return;
    }
    setErro(undefined);
    setEnviando(true);
    const documentos = { ...verificacao.documentos };
    try {
      for (const tipo of TIPOS) {
        const arquivo = arquivos[tipo];
        if (!arquivo) continue;
        setProgresso((anterior) => ({ ...anterior, [tipo]: 0 }));
        const urlResposta = await requisitarContaCliente<{ uploadUrl: string; arquivoId: string }>("/api/conta/verificacao/upload-url", {
          metodo: "POST",
          corpo: { tipo, contentType: arquivo.type, tamanho: arquivo.size },
        });
        await enviarArquivo(urlResposta.uploadUrl, arquivo, (percentual) => {
          setProgresso((anterior) => ({ ...anterior, [tipo]: percentual }));
        });
        documentos[tipo] = true;
        setVerificacao((anterior) => anterior ? { ...anterior, documentos: { ...anterior.documentos, [tipo]: true } } : anterior);
        setArquivos((anterior) => ({ ...anterior, [tipo]: null }));
        setProgresso((anterior) => ({ ...anterior, [tipo]: undefined }));
        if (camposArquivo.current[tipo]) camposArquivo.current[tipo]!.value = "";
      }

      if (!documentos.documento || !documentos.selfie) {
        setVerificacao((anterior) => anterior ? { ...anterior, documentos } : anterior);
        setErro("Escolha o documento e a selfie para solicitar a análise.");
        return;
      }

      const resposta = await requisitarContaCliente<EstadoVerificacao>("/api/conta/verificacao", { metodo: "POST", corpo: {} });
      aplicarVerificacao(resposta);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível enviar os documentos.");
      setProgresso({});
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) return <p role="status" className="flex items-center gap-2"><Spinner /> Carregando verificação…</p>;
  if (erro && !verificacao) {
    return (
      <div className="flex max-w-xl flex-col items-start gap-3">
        <p role="alert">{erro}</p>
        <Button variant="outline" onClick={() => { setCarregando(true); setErro(undefined); void carregar(); }}>Tentar novamente</Button>
      </div>
    );
  }
  if (!verificacao) return null;

  const documentosCompletos = verificacao.documentos.documento && verificacao.documentos.selfie;
  const reenvioObrigatorio = verificacao.status === "reprovado";
  const podeEnviar = reenvioObrigatorio
    ? TIPOS.every((tipo) => arquivos[tipo] !== null)
    : TIPOS.every((tipo) => verificacao.documentos[tipo] || arquivos[tipo] !== null);
  const cpfExibido = usuario?.cpfVerificado
    ? (usuario.cpf ?? mascararCpf(""))
    : usuario?.cpf
      ? formatarCpf(usuario.cpf)
      : "";

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-tinta-suave">Status da identidade</p>
        <p className="font-semibold" role="status">{rotuloStatus(verificacao.status)}</p>
      </div>

      {verificacao.status === "aprovado" ? (
        <Alert role="status" className="border-border bg-superficie-alt text-tinta">
          <AlertTitle>Identidade aprovada</AlertTitle>
          <AlertDescription className="text-tinta-suave">Sua conta está liberada para as ações de vendedor.</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-1">
        <Texto id="verificacao-cpf" rotulo="CPF" value={cpfExibido} readOnly placeholder="Adicione seu CPF nos dados da conta" />
        {!usuario?.cpf ? <p className="text-sm text-tinta-suave"><Link className="text-petroleo underline underline-offset-4" href="/conta/dados">Adicionar CPF em Dados e login</Link></p> : null}
      </div>

      {usuario?.modoVendedor ? (
        <>
          {verificacao.status !== "aprovado" ? (
            <div className="flex flex-col gap-2">
              {TIPOS.map((tipo) => {
                const id = `arquivo-${tipo}`;
                const recebido = verificacao.documentos[tipo];
                const arquivo = arquivos[tipo];
                const percentual = progresso[tipo];
                return (
                  <div key={tipo} className="flex flex-col gap-2 border-b border-border py-3 last:border-b-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <label htmlFor={id} className="font-semibold">{ROTULOS[tipo]}</label>
                      <span className="text-sm text-tinta-suave">
                        {percentual !== undefined ? `Enviando ${percentual}%` : arquivo ? "Arquivo pronto para envio" : recebido ? "Arquivo recebido" : "PDF, JPG ou PNG · até 10 MB"}
                      </span>
                    </div>
                    {percentual !== undefined ? (
                      <Progress value={percentual} aria-label={`Envio de ${ROTULOS[tipo]}`} className="gap-1">
                        <ProgressLabel className="sr-only">Enviando {ROTULOS[tipo]}</ProgressLabel>
                        <ProgressValue className="sr-only" />
                      </Progress>
                    ) : null}
                    <input
                      ref={(elemento) => { camposArquivo.current[tipo] = elemento; }}
                      id={id}
                      name={tipo}
                      type="file"
                      accept={tipo === "documento" ? ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" : ".jpg,.jpeg,.png,image/jpeg,image/png"}
                      disabled={enviando}
                      aria-describedby={errosArquivo[tipo] ? `${id}-erro` : `${id}-ajuda`}
                      aria-invalid={Boolean(errosArquivo[tipo])}
                      className="w-full rounded-md border border-borda-campo bg-papel px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-superficie-alt file:px-3 file:py-1.5 file:font-semibold file:text-tinta"
                      onChange={(evento) => escolherArquivo(tipo, evento.target.files?.[0])}
                    />
                    <p id={`${id}-ajuda`} className="text-sm text-tinta-suave">{tipo === "documento" ? "RG ou CNH, frente e verso no mesmo arquivo." : "Mostre o rosto com boa iluminação, sem acessórios que o cubram."}</p>
                    {errosArquivo[tipo] ? <p id={`${id}-erro`} className="text-sm text-destructive" role="alert">{errosArquivo[tipo]}</p> : null}
                  </div>
                );
              })}
            </div>
          ) : null}

          <Alert role="note" className="border-border bg-superficie-alt text-tinta">
            <AlertTitle>Uso dos seus documentos</AlertTitle>
            <AlertDescription className="text-tinta-suave">Usamos o documento e a selfie somente para confirmar sua identidade e proteger as vendas e os saques. O navegador não salva os arquivos. Consulte a <Link href="/privacidade" className="underline underline-offset-4">Política de Privacidade</Link>.</AlertDescription>
          </Alert>

          {verificacao.status !== "aprovado" ? (
            <Button size="lg" disabled={!podeEnviar || enviando} onClick={() => void enviarParaAnalise()}>
              {enviando ? "Enviando…" : reenvioObrigatorio ? "Enviar novamente para análise" : documentosCompletos ? "Enviar para análise" : "Enviar documentos"}
            </Button>
          ) : null}
        </>
      ) : (
        <Alert className="border-border bg-superficie-alt text-tinta">
          <AlertTitle>Ative o modo vendedor para continuar</AlertTitle>
          <AlertDescription className="text-tinta-suave">Use a mesma conta para vender. O modo vendedor começa em Dados e login.</AlertDescription>
          <div className="pt-1"><Button size="sm" variant="outline" render={<Link href="/conta/dados" />}>Ir para Dados e login</Button></div>
        </Alert>
      )}

      <BloqueioVerificacao acao="ambos" status={verificacao.status} motivo={verificacao.motivo} />
      {erro ? <p className="text-sm text-destructive" role="alert">{erro}</p> : null}
    </div>
  );
}
