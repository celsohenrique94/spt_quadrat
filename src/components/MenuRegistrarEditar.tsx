import Link from "next/link";

const CLASSES_BOTAO_MENU =
  "flex items-center justify-center w-full min-h-12 px-4 py-3 text-base font-semibold text-tinta bg-superficie border border-linha-forte rounded-lg transition-colors hover:text-marca hover:bg-marca-clara hover:border-marca-borda";

// Menu simples e centralizado de cada cadastro do admin: cada botão abre sua própria página.
export function MenuRegistrarEditar({ caminhoBase, titulo }: { caminhoBase: string; titulo: string }) {
  return (
    <nav aria-label={`Ações de ${titulo}`} className="flex flex-col w-full max-w-xs mx-auto gap-3">
      <Link href={`${caminhoBase}/registrar`} className={CLASSES_BOTAO_MENU}>
        Registrar
      </Link>
      <Link href={`${caminhoBase}/editar`} className={CLASSES_BOTAO_MENU}>
        Editar
      </Link>
    </nav>
  );
}
