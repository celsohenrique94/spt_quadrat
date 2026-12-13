import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { EstruturaNavegacao } from "@/components/EstruturaNavegacao";
import { Footer } from "@/components/Footer";
import { SCRIPT_TEMA_INICIAL } from "@/lib/tema";
import "./globals.css";

const fonteInter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SPT — Quadrat Topografia",
  description: "Sistema de Padronização Topográfica da Quadrat Topografia.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: o script do <head> adiciona data-tema antes de o React hidratar.
    <html lang="pt-BR" className={fonteInter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA_INICIAL }} />
      </head>
      <body className="flex flex-col min-h-dvh font-sans text-base/relaxed text-texto bg-fundo antialiased">
        <EstruturaNavegacao>{children}</EstruturaNavegacao>
        <Footer />
      </body>
    </html>
  );
}
