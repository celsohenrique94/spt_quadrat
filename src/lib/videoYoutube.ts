const DOMINIOS_YOUTUBE = ["youtube.com", "youtube-nocookie.com"];

// O id de todo vídeo do YouTube tem 11 caracteres (letras, números, "-" e "_"). Conferir o formato
// também garante que o id pode ir direto no endereço do player.
const FORMATO_ID_VIDEO = /^[\w-]{11}$/;

// Aceita os formatos de link do YouTube: youtu.be/ID, youtube.com/watch?v=ID e youtube.com/shorts|embed|live/ID.
// Devolve null para qualquer outro link, que a tela mostra como um botão que abre o link.
export function idVideoYoutube(link: string): string | null {
  // Os links passam pela conferência do admin, mas um registro pode ser alterado direto no Supabase.
  if (!URL.canParse(link)) return null;
  const endereco = new URL(link);
  const dominio = endereco.hostname.replace(/^(www|m)\./, "");

  const id =
    dominio === "youtu.be"
      ? endereco.pathname.split("/")[1]
      : DOMINIOS_YOUTUBE.includes(dominio)
        ? (endereco.searchParams.get("v") ?? endereco.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1])
        : null;

  return id && FORMATO_ID_VIDEO.test(id) ? id : null;
}
