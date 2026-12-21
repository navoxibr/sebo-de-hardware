import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { apagarCookieEquipe, exigirPermissaoEquipe, gravarCookieEquipe, validarCredencialEquipe } from "@/lib/api/equipe/servidor";
import { lerJsonEquipe, respostaErroEquipe, validarOrigemEquipe } from "@/lib/api/equipe/rotas";

const credenciaisSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido.").max(254),
  senha: z.string().min(1, "Informe a senha.").max(160),
});

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigemEquipe(request);
  if (origemInvalida) return origemInvalida;
  try {
    const credenciais = credenciaisSchema.parse(await lerJsonEquipe(request));
    const sessao = validarCredencialEquipe(credenciais.email, credenciais.senha);
    await gravarCookieEquipe(sessao);
    return NextResponse.json({ equipe: { id: sessao.id, nome: sessao.nome } });
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}

export async function DELETE(request: NextRequest) {
  const origemInvalida = validarOrigemEquipe(request);
  if (origemInvalida) return origemInvalida;
  try {
    await exigirPermissaoEquipe("equipe:sair");
    await apagarCookieEquipe();
    return new NextResponse(null, { status: 204 });
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
