import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DestaquesEquipe } from "@/lib/api/equipe/contrato";

const rotulos: Record<DestaquesEquipe["estados"][number]["valor"], string> = { agendado: "Agendado", ativo: "Ativo", encerrado: "Encerrado" };

export function DestaquesEquipePainel({ dados }: { dados: DestaquesEquipe }) {
  return (
    <section aria-labelledby="titulo-destaques">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 id="titulo-destaques" className="font-heading text-h1 [text-wrap:balance]">Destaques e espaços</h1><p className="mt-2 text-tinta-suave [text-wrap:pretty]">Consulte os locais disponíveis e o ciclo de veiculação.</p></div>
        <Button type="button" disabled aria-describedby="aviso-publicacao">Criar destaque</Button>
      </div>
      <p id="aviso-publicacao" className="mt-5 rounded-md border border-borda bg-superficie-alt px-4 py-3 text-sm text-tinta-suave">Publicação paga desativada por configuração. A decisão D9 sobre o modelo de venda ainda não foi confirmada; nenhum anúncio pode ser vendido ou publicado por esta tela.</p>

      <section aria-labelledby="titulo-espacos" className="mt-8">
        <h2 id="titulo-espacos" className="font-heading text-h2">Espaços disponíveis</h2>
        <div className="mt-3">
          <Table>
            <caption className="sr-only">Espaços de destaque previstos no painel</caption>
            <TableHeader><TableRow><TableHead>Espaço</TableHead><TableHead>Local</TableHead><TableHead>Publicação</TableHead></TableRow></TableHeader>
            <TableBody>{dados.espacos.map((espaco) => <TableRow key={espaco.id}><TableHead scope="row" className="whitespace-normal">{espaco.nome}</TableHead><TableCell className="whitespace-normal">{espaco.local}</TableCell><TableCell><Badge variant="outline">Desativada</Badge></TableCell></TableRow>)}</TableBody>
          </Table>
        </div>
      </section>

      <section aria-labelledby="titulo-estados-destaque" className="mt-8">
        <h2 id="titulo-estados-destaque" className="font-heading text-h2">Estados de veiculação</h2>
        <div className="mt-3">
          <Table>
            <caption className="sr-only">Significado dos estados de destaque</caption>
            <TableHeader><TableRow><TableHead>Estado</TableHead><TableHead>Significado</TableHead></TableRow></TableHeader>
            <TableBody>{dados.estados.map((estado) => <TableRow key={estado.valor}><TableHead scope="row"><Badge variant="outline">{rotulos[estado.valor]}</Badge></TableHead><TableCell className="whitespace-normal">{estado.definicao}</TableCell></TableRow>)}</TableBody>
          </Table>
        </div>
      </section>

      <section aria-labelledby="titulo-campanhas" className="mt-8">
        <h2 id="titulo-campanhas" className="font-heading text-h2">Campanhas</h2>
        <Empty className="mt-3 min-h-40 rounded-md border border-borda border-dashed">
          <EmptyHeader><EmptyTitle>Nenhuma campanha cadastrada</EmptyTitle><EmptyDescription>O mock não contém campanhas de exemplo. Quando o modelo de venda for confirmado, esta lista poderá mostrar itens agendados, ativos e encerrados.</EmptyDescription></EmptyHeader>
        </Empty>
      </section>
    </section>
  );
}
