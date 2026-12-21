import { ClerkProvider } from "@clerk/nextjs";
import { ptBR } from "@clerk/localizations/pt-BR";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { EstruturaNavegacao } from "@/components/EstruturaNavegacao";
import { Footer } from "@/components/Footer";
import { listarSoftwaresMenu } from "@/lib/consulta";
import { APARENCIA_LOGIN, CAMINHO_ADMIN, CAMINHO_ENTRAR } from "@/lib/login";
import { SCRIPT_TEMA_INICIAL } from "@/lib/tema";
import "./globals.css";

const fonteInter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  // Base dos links da prévia (a imagem) quando alguém envia o endereço do site. Trocar se o site ganhar domínio próprio.
  metadataBase: new URL("https://sistemapadronizacaotopografico.vercel.app"),
  // Cada página põe só o próprio nome ("QGIS"), e o modelo completa: "QGIS — SPT".
  title: { default: "SPT — Quadrat Topografia", template: "%s — SPT" },
  description:
    "Consulte os padrões de campo e de escritório da Quadrat Topografia: códigos, equipamentos, comandos, templates e rotinas.",
  // Sem título e descrição aqui: a prévia usa os da página enviada. A imagem é o src/app/opengraph-image.png.
  openGraph: { type: "website", locale: "pt_BR", siteName: "SPT — Quadrat Topografia" },
  twitter: { card: "summary" },
  // Site de uso interno: os buscadores não listam as páginas. A prévia do link continua funcionando.
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const softwares = await listarSoftwaresMenu();

  return (
    // suppressHydrationWarning: o script do <head> adiciona data-tema antes de o React hidratar.
    <html lang="pt-BR" className={fonteInter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA_INICIAL }} />
      </head>
      <body className="flex flex-col min-h-dvh font-sans text-base/relaxed text-texto bg-fundo antialiased">
        {/* Sem a opção `dynamic`, o Clerk não obriga as páginas a serem montadas na hora: as páginas
            públicas continuam prontas no build, e o login é lido no navegador. */}
        <ClerkProvider
          localization={ptBR}
          appearance={APARENCIA_LOGIN}
          signInUrl={CAMINHO_ENTRAR}
          signInFallbackRedirectUrl={CAMINHO_ADMIN}
          afterSignOutUrl="/"
        >
          <EstruturaNavegacao softwares={softwares}>
            {children}
            <Footer />
          </EstruturaNavegacao>
        </ClerkProvider>
      </body>
    </html>
  );
}
