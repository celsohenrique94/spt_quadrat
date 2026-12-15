import { Show, UserButton } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { ID_BARRA_LATERAL } from "@/components/BarraLateral";
import { BotaoTema } from "@/components/BotaoTema";
import { IconeBusca, IconeFechar, IconeMenu } from "@/components/Icones";
import { CAMINHO_ADMIN, CAMINHO_ENTRAR, caminhoDoAdmin } from "@/lib/login";

const CLASSES_BOTAO_TOPO =
  "inline-flex items-center min-h-10 px-4 py-2 text-sm font-semibold whitespace-nowrap border rounded-md transition-colors";

const CLASSES_BOTAO_TOPO_NORMAL =
  "text-white bg-tinta border-tinta hover:bg-neutral-800 hover:border-neutral-800 dark:text-black dark:bg-white dark:border-white dark:hover:bg-white dark:hover:border-white";

interface PropriedadesHeader {
  menuAberto: boolean;
  aoAlternarMenu: () => void;
  aoNavegar: () => void;
}

function LinkPainelAdmin({ rotaAdminAtiva, aoNavegar }: { rotaAdminAtiva: boolean; aoNavegar: () => void }) {
  return (
    <Link
      href={CAMINHO_ADMIN}
      aria-current={rotaAdminAtiva ? "page" : undefined}
      onClick={aoNavegar}
      className={`${CLASSES_BOTAO_TOPO} ${
        rotaAdminAtiva ? "text-sobre-marca bg-marca border-marca" : CLASSES_BOTAO_TOPO_NORMAL
      }`}
    >
      {/* No celular fica só "Admin", para caber ao lado do perfil. O span de fora segura o espaço
          antes de "Admin", que o flex do link apagaria. */}
      <span>
        <span className="hidden sm:inline">Painel</span> Admin
      </span>
    </Link>
  );
}

function LinkPainelAdminDaRota({ aoNavegar }: { aoNavegar: () => void }) {
  return <LinkPainelAdmin rotaAdminAtiva={caminhoDoAdmin(usePathname())} aoNavegar={aoNavegar} />;
}

export function Header({ menuAberto, aoAlternarMenu, aoNavegar }: PropriedadesHeader) {
  return (
    <header className="sticky top-0 z-40 h-15 bg-fundo border-b border-linha print:hidden">
      {/* Mesma largura máxima do conteúdo; lg:pl-6 alinha o logo ao texto da barra lateral e lg:pr-12 à borda direita da página. */}
      <div className="flex items-center w-full max-w-[1320px] h-full mx-auto px-4 gap-2 sm:px-8 sm:gap-3 lg:pr-12 lg:pl-6">
        <button
          type="button"
          aria-label={menuAberto ? "Fechar menu de navegação" : "Abrir menu de navegação"}
          aria-expanded={menuAberto}
          aria-controls={ID_BARRA_LATERAL}
          onClick={aoAlternarMenu}
          className="grid place-items-center size-11 -ml-2.5 text-tinta rounded-md cursor-pointer transition-colors hover:bg-sutil lg:hidden"
        >
          {menuAberto ? (
            <IconeFechar className="size-5.5" />
          ) : (
            <IconeMenu className="size-5.5" />
          )}
        </button>

        {/* lg:w-60 são os 264px da barra lateral menos o lg:pl-6: o Início termina na linha da barra. */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3 lg:w-60">
          <Link
            href="/"
            aria-label="Página inicial Quadrat Topografia"
            onClick={aoNavegar}
            className="flex shrink-0 items-center rounded-md"
          >
            <Image
              src="/logoquadrat-horizontal.png"
              alt="Logo Quadrat Topografia"
              width={1024}
              height={238}
              loading="eager"
              className="w-auto h-6 dark:hidden"
            />
            <Image
              src="/logoquadrat-horizontal-branca.png"
              alt="Logo Quadrat Topografia"
              width={1024}
              height={238}
              loading="eager"
              className="hidden w-auto h-6 dark:block"
            />
          </Link>

          <span aria-hidden="true" className="hidden w-px h-5 bg-linha sm:block" />
          {/* No celular só cabe a lupa, com o Admin e o perfil: a página inicial continua no logo e no Início da
              gaveta. De 640 a 767px a lupa fica sem o nome, para caber ao lado de Início; o nome continua
              para o leitor de tela. */}
          <Link
            href="/"
            onClick={aoNavegar}
            className="hidden shrink-0 items-center h-10 px-4 text-sm font-semibold whitespace-nowrap text-tinta bg-fundo border border-linha-forte rounded-md transition-colors hover:bg-sutil sm:inline-flex lg:ml-auto"
          >
            Início
          </Link>
        </div>
        <Link
          href="/busca"
          onClick={aoNavegar}
          className="inline-flex shrink-0 items-center justify-center size-10 gap-2 text-sm font-semibold whitespace-nowrap text-tinta bg-fundo border border-linha-forte rounded-md transition-colors hover:bg-sutil md:w-auto md:px-4"
        >
          <IconeBusca className="size-4.5" />
          <span className="sr-only md:not-sr-only">Buscar</span>
        </Link>

        <BotaoTema />

        <Show when="signed-out">
          <Link href={CAMINHO_ENTRAR} onClick={aoNavegar} className={`${CLASSES_BOTAO_TOPO} ${CLASSES_BOTAO_TOPO_NORMAL}`}>
            Login
          </Link>
        </Show>

        <Show when="signed-in">
          {/* Mesmo motivo do Suspense da barra lateral: até o endereço chegar, o botão aparece sem destaque. */}
          <Suspense fallback={<LinkPainelAdmin rotaAdminAtiva={false} aoNavegar={aoNavegar} />}>
            <LinkPainelAdminDaRota aoNavegar={aoNavegar} />
          </Suspense>
          <UserButton />
        </Show>
      </div>
    </header>
  );
}
