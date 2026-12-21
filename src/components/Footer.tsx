import { IconeProcedimentos } from "@/components/Icones";

// Formulário do Google onde a equipe avisa. As respostas ficam na conta que criou o formulário, e não no SPT.
const LINK_FORMULARIO =
  "https://docs.google.com/forms/d/e/1FAIpQLSexmgAs2kZW3liCnBdIkJy5kGYXhx_2IXTt22mmbTx-fFvFEw/viewform";

export function Footer() {
  return (
    <footer className="flex flex-wrap items-center mt-auto pt-6 gap-x-3 text-sm text-texto print:hidden">
      <p>Achou um erro ou falta algum código?</p>
      <a
        href={LINK_FORMULARIO}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center min-h-11 gap-1.5 font-semibold text-marca rounded-md hover:underline"
      >
        <IconeProcedimentos className="size-4.5" />
        Avise aqui
      </a>
    </footer>
  );
}
