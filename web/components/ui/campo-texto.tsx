import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** Campo de formulário com rótulo, erro e acessibilidade ligados. */
export function Texto({
  id,
  rotulo,
  erro,
  className,
  ...props
}: React.ComponentProps<"input"> & { id: string; rotulo: string; erro?: string }) {
  return (
    <Field data-invalid={erro ? true : undefined} className={className}>
      <FieldLabel htmlFor={id}>{rotulo}</FieldLabel>
      <Input
        id={id}
        aria-invalid={!!erro}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className="h-11 rounded-xl bg-papel px-4"
        {...props}
      />
      {erro ? <FieldError id={`${id}-erro`}>{erro}</FieldError> : null}
    </Field>
  );
}
