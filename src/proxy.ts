import { clerkMiddleware } from "@clerk/nextjs/server";
import { CAMINHO_ENTRAR, caminhoDoAdmin } from "@/lib/login";

// Todas as páginas do painel admin exigem login: quem não entrou vai para a tela de login e, depois de
// entrar, volta para a página que tentou abrir. As ações que gravam também conferem o login (dupla proteção).
export default clerkMiddleware(
  async (auth, pedido) => {
    if (caminhoDoAdmin(pedido.nextUrl.pathname)) await auth.protect();
  },
  { signInUrl: CAMINHO_ENTRAR },
);

export const config = {
  matcher: [
    // Pula os arquivos internos do Next e os arquivos estáticos, a não ser que apareçam na busca.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    // Rotas do próprio Clerk.
    "/__clerk/(.*)",
  ],
};
