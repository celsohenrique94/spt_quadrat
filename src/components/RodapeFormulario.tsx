import type { EstadoFormulario } from "@/lib/estadoFormulario";

interface PropriedadesRodapeFormulario {
  estado: EstadoFormulario;
  enviando: boolean;
  // Só no Editar: nada mudou em relação ao registro gravado, então não há o que salvar.
  semAlteracoes?: boolean;
}

export function RodapeFormulario({ estado, enviando, semAlteracoes = false }: PropriedadesRodapeFormulario) {
  return (
    <div className="flex flex-col items-start pt-4 gap-2 border-t border-linha">
      <button
        type="submit"
        disabled={enviando || semAlteracoes}
        className={`inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-sobre-marca bg-marca border border-marca rounded-md cursor-pointer transition-colors hover:bg-marca-forte disabled:opacity-60 ${
          enviando ? "disabled:cursor-wait" : "disabled:cursor-not-allowed"
        }`}
      >
        {enviando ? "Salvando…" : "Salvar"}
      </button>
      <p
        aria-live="polite"
        className={`text-sm font-semibold ${estado.situacao === "erro" ? "text-erro" : "text-sucesso"}`}
      >
        {estado.mensagem}
      </p>
      {semAlteracoes && !estado.mensagem && (
        <p className="text-sm text-suave">Nenhuma alteração para salvar.</p>
      )}
    </div>
  );
}
