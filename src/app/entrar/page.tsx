import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Entrar — SPT",
};

// Tela de login do painel admin. `routing="hash"` põe as etapas do login depois do # (ex.: /entrar#/factor-one),
// assim a página continua num endereço só e é gerada no build, como as outras páginas públicas.
export default function EntrarPage() {
  return (
    <div className="flex justify-center py-6 sm:py-10">
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <SignIn routing="hash" />
      </Suspense>
    </div>
  );
}
