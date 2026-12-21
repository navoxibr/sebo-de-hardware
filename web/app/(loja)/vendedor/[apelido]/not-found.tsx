import Link from "next/link";

export default function VendedorNaoEncontrado() {
  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-12 md:px-6" aria-labelledby="vendedor-nao-encontrado-titulo">
      <div className="max-w-xl">
        <h1 id="vendedor-nao-encontrado-titulo" className="text-h1">Vendedor não encontrado</h1>
        <p className="mt-3 text-base leading-relaxed text-tinta-suave">Este perfil não existe ou não está disponível para consulta.</p>
        <Link href="/" className="mt-5 inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm font-medium text-petroleo underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo">
          Voltar para a loja
        </Link>
      </div>
    </div>
  );
}
