import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { GaleriaMidias } from "@/components/GaleriaMidias";

describe("GaleriaMidias", () => {
  it("mostra a foto como miniatura que abre a imagem em outra aba", () => {
    render(<GaleriaMidias midias={[{ tipo: "foto", rotulo: "Foto de referência", link: "https://x.dev/poste.jpg" }]} />);

    const imagem = screen.getByRole("img", { name: "Foto de referência" });
    expect(imagem).toHaveAttribute("src", "https://x.dev/poste.jpg");
    expect(imagem).toHaveAttribute("loading", "lazy");
    expect(screen.getByRole("link", { name: "Foto de referência" })).toHaveAttribute("target", "_blank");
  });

  it("foto do Cloudinary: a miniatura vem reduzida, e o clique abre a imagem original", () => {
    const original = "https://res.cloudinary.com/quadrat/image/upload/v1/imagens/poste.jpg";
    render(<GaleriaMidias midias={[{ tipo: "foto", rotulo: "Foto de referência", link: original }]} />);

    expect(screen.getByRole("img", { name: "Foto de referência" })).toHaveAttribute(
      "src",
      "https://res.cloudinary.com/quadrat/image/upload/f_auto,q_auto,w_1200,c_limit/v1/imagens/poste.jpg",
    );
    expect(screen.getByRole("link", { name: "Foto de referência" })).toHaveAttribute("href", original);
  });

  it("no vídeo do YouTube mostra só a capa, e o player sem cookies carrega ao tocar", async () => {
    const usuario = userEvent.setup();
    const { container } = render(
      <GaleriaMidias
        midias={[{ tipo: "video", rotulo: "Vídeo explicativo", link: "https://youtu.be/dQw4w9WgXcQ" }]}
      />,
    );

    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector("img")).toHaveAttribute("src", "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg");

    await usuario.click(screen.getByRole("button", { name: "Assistir: Vídeo explicativo" }));

    const player = screen.getByTitle("Vídeo explicativo");
    expect(player).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1");
    expect(screen.queryByRole("button", { name: "Assistir: Vídeo explicativo" })).not.toBeInTheDocument();
  });

  it("vídeo fora do YouTube vira um botão que abre o link em outra aba", () => {
    const { container } = render(
      <GaleriaMidias midias={[{ tipo: "video", rotulo: "Vídeo do passo 1", link: "https://vimeo.com/123456" }]} />,
    );

    const botao = screen.getByRole("link", { name: "Assistir vídeo" });
    expect(botao).toHaveAttribute("href", "https://vimeo.com/123456");
    expect(botao).toHaveAttribute("target", "_blank");
    expect(container.querySelector("iframe")).toBeNull();
  });
});
