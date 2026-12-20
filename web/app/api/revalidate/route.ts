import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { z } from "zod";

const corpoSchema = z.object({
  tags: z.array(z.string().min(1).max(160)).min(1).max(50),
}).strict();

function tagConhecida(tag: string): boolean {
  return tag === "products" || tag === "offers" ||
    /^product-[a-z0-9][a-z0-9-]{0,119}$/.test(tag) ||
    /^offer-[A-Za-z0-9_-]{1,120}$/.test(tag) ||
    /^product-offers-[A-Za-z0-9_-]{1,120}$/.test(tag);
}

function segredoConfere(recebido: string, esperado: string): boolean {
  const hashRecebido = createHash("sha256").update(recebido).digest();
  const hashEsperado = createHash("sha256").update(esperado).digest();
  return timingSafeEqual(hashRecebido, hashEsperado);
}

export async function POST(request: Request) {
  const segredo = process.env.SEBO_REVALIDATE_SECRET?.trim();
  if (!segredo) return Response.json({ erro: "A revalidação não está configurada." }, { status: 503 });
  if (!segredoConfere(request.headers.get("x-revalidate-secret") ?? "", segredo)) {
    return Response.json({ erro: "Credencial inválida." }, { status: 401 });
  }

  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch {
    return Response.json({ erro: "O corpo precisa ser um JSON válido." }, { status: 400 });
  }
  const validacao = corpoSchema.safeParse(corpo);
  if (!validacao.success || !validacao.data.tags.every(tagConhecida)) {
    return Response.json({ erro: "O corpo precisa conter apenas tags de catálogo conhecidas." }, { status: 400 });
  }

  const tags = [...new Set(validacao.data.tags)];
  for (const tag of tags) revalidateTag(tag, "max");
  return Response.json({ revalidado: true, tags });
}
