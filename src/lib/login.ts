// Endereços do login do painel admin.
export const CAMINHO_ENTRAR = "/entrar";
export const CAMINHO_ADMIN = "/admin";

// "/administrativo" não é do painel: só "/admin" e o que vem depois de "/admin/".
export function caminhoDoAdmin(caminho: string) {
  return caminho === CAMINHO_ADMIN || caminho.startsWith(`${CAMINHO_ADMIN}/`);
}

// Visual da tela de login e do menu do perfil, com as cores do tema do SPT. As cores são as variáveis
// do globals.css: quando o tema muda para escuro, o login acompanha sozinho.
export const APARENCIA_LOGIN = {
  variables: {
    colorPrimary: "var(--color-marca)",
    colorPrimaryForeground: "var(--color-sobre-marca)",
    colorBackground: "var(--color-superficie)",
    colorForeground: "var(--color-tinta)",
    colorMutedForeground: "var(--color-suave)",
    colorInput: "var(--color-superficie)",
    colorInputForeground: "var(--color-tinta)",
    colorBorder: "var(--color-linha-forte)",
    colorDanger: "var(--color-erro)",
    colorSuccess: "var(--color-sucesso)",
    fontFamily: "var(--font-sans)",
    borderRadius: "2px",
  },
  // Sem isto o exemplo do campo usa a cor dos textos de apoio e parece já preenchido.
  elements: {
    formFieldInput: { "&::placeholder": { color: "var(--color-exemplo)" } },
  },
};
