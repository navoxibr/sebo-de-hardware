import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { StatusVerificacao } from "@/lib/api/conta/contrato";

export function BloqueioVerificacao({
  acao,
  status,
  motivo,
}: {
  acao: "publicar" | "sacar" | "ambos";
  status: StatusVerificacao;
  motivo: string | null;
}) {
  if (status === "aprovado") return null;

  const acaoLegivel = acao === "publicar"
    ? "publicar anúncios"
    : acao === "sacar"
      ? "solicitar saques"
      : "publicar anúncios e solicitar saques";
  const titulo = status === "reprovado" ? "Verificação reprovada" : "Verifique sua identidade para continuar";
  const descricao = status === "reprovado"
    ? `${motivo ? `Motivo: ${motivo}. ` : ""}Envie os documentos novamente. Você poderá ${acaoLegivel} depois da aprovação.`
    : `Você poderá ${acaoLegivel} quando a verificação de identidade for aprovada.`;

  return (
    <Alert role={status === "reprovado" ? "alert" : "status"} variant={status === "reprovado" ? "destructive" : "default"} className={status === "reprovado" ? "border-destructive/40 bg-papel" : "border-border bg-superficie-alt text-tinta"}>
      <AlertTitle className="font-semibold">{titulo}</AlertTitle>
      <AlertDescription className={status === "reprovado" ? "break-words text-destructive" : "break-words text-tinta-suave"}>{descricao}</AlertDescription>
      <div className="pt-1">
        <Button size="sm" variant="outline" render={<Link href="/conta/verificacao" />}>
          {status === "reprovado" ? "Enviar novamente" : "Continuar verificação"}
        </Button>
      </div>
    </Alert>
  );
}
