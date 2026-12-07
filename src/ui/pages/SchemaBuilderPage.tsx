import { SchemaCanvas } from '../systems/canvas/SchemaCanvas';

/** Página do psicólogo: quadro livre ocupando a área útil. */
export function SchemaBuilderPage() {
  return (
    <div className="flex h-[calc(100dvh-7rem)] flex-col gap-3 md:h-full">
      <div>
        <h1 className="text-xl font-semibold text-ink">Quadro de esquemas</h1>
        <p className="text-sm text-ink-muted">Espaço livre: monte caixas, conecte com setas e organize do seu jeito.</p>
      </div>
      <div className="min-h-0 flex-1">
        <SchemaCanvas boardKey="demo" />
      </div>
    </div>
  );
}
