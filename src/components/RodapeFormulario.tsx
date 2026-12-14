import type { EstadoFormulario } from "@/lib/estadoFormulario";

export function RodapeFormulario({ estado, enviando }: { estado: EstadoFormulario; enviando: boolean }) {
  return (
    <div className="flex flex-col items-start pt-4 gap-2 border-t border-linha">
      <button
        type="submit"
        disabled={enviando}
        className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-sobre-marca bg-marca border border-marca rounded-md cursor-pointer transition-colors hover:bg-marca-forte disabled:opacity-60 disabled:cursor-wait"
      >
        {enviando ? "Salvando…" : "Salvar"}
      </button>
      <p
        aria-live="polite"
        className={`text-sm font-semibold ${estado.situacao === "erro" ? "text-erro" : "text-sucesso"}`}
      >
        {estado.mensagem}
      </p>
    </div>
  );
}
