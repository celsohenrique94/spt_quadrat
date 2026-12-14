"use client";

import "./globals.css";

// Aparece só quando nem o layout do site (topo, menu e login) consegue ser montado. Substitui a página
// inteira, por isso tem o próprio <html> e <body>, sem o tema escolhido pela pessoa.
export default function ErroGeral({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body className="grid place-items-center min-h-dvh p-6 font-sans text-base/relaxed text-texto bg-fundo antialiased">
        <title>Erro — SPT</title>
        <main className="flex flex-col items-start max-w-md gap-4">
          <h1 className="text-[26px]/tight font-bold tracking-tight text-tinta">O site não conseguiu carregar</h1>
          <p className="text-[17px] text-suave">
            Tente de novo em instantes. Se o problema continuar, avise o responsável pelo site.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-sobre-marca bg-marca border border-marca rounded-md cursor-pointer transition-colors hover:bg-marca-forte"
          >
            Tentar de novo
          </button>
        </main>
      </body>
    </html>
  );
}
