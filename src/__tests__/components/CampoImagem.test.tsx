import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLayoutEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CampoImagem } from "@/components/CampoImagem";
import { MENSAGENS_IMAGEM, TAMANHO_MAXIMO_IMAGEM, type ResultadoEnvioImagem } from "@/lib/imagens";

const { enviarImagemSimulado } = vi.hoisted(() => ({
  enviarImagemSimulado: vi.fn<(formulario: FormData) => Promise<ResultadoEnvioImagem>>(),
}));

vi.mock("@/app/admin/acoesImagem", () => ({ enviarImagem: enviarImagemSimulado }));

const LINK_ENVIADO = "https://res.cloudinary.com/demo/image/upload/imagens/abc123.png";

function seletorArquivo() {
  return document.getElementById("foto-arquivo") as HTMLInputElement;
}

function renderizar(valorInicial?: string) {
  return render(
    <form>
      <CampoImagem id="foto" nome="linkFoto" rotulo="Link da foto" opcional valorInicial={valorInicial} />
    </form>,
  );
}

describe("CampoImagem", () => {
  beforeEach(() => {
    enviarImagemSimulado.mockReset();
  });

  it("envia o arquivo escolhido, preenche o link e mostra a prévia", async () => {
    const usuario = userEvent.setup();
    enviarImagemSimulado.mockResolvedValueOnce({ link: LINK_ENVIADO });
    renderizar();

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    await usuario.upload(seletorArquivo(), new File(["x"], "poste.png", { type: "image/png" }));

    expect(await screen.findByLabelText(/Link da foto/)).toHaveValue(LINK_ENVIADO);
    expect(screen.getByRole("img", { name: "Prévia: Link da foto" })).toHaveAttribute("src", LINK_ENVIADO);
    const enviado = enviarImagemSimulado.mock.calls[0][0].get("imagem") as File;
    expect(enviado.name).toBe("poste.png");
  });

  it("mostra \"Enviando imagem…\" e bloqueia o botão enquanto envia", async () => {
    const usuario = userEvent.setup();
    let responder: (resultado: ResultadoEnvioImagem) => void = () => {};
    enviarImagemSimulado.mockReturnValueOnce(new Promise((resolver) => (responder = resolver)));
    renderizar();

    await usuario.upload(seletorArquivo(), new File(["x"], "poste.png", { type: "image/png" }));

    expect(screen.getByRole("button", { name: MENSAGENS_IMAGEM.enviando })).toBeDisabled();
    responder({ link: LINK_ENVIADO });
    expect(await screen.findByRole("button", { name: "Enviar imagem" })).toBeEnabled();
  });

  it("recusa na tela o tipo e o tamanho errados, sem enviar", async () => {
    // applyAccept: false deixa o teste escolher um arquivo que o seletor normalmente esconderia.
    const usuario = userEvent.setup({ applyAccept: false });
    renderizar();

    await usuario.upload(seletorArquivo(), new File(["x"], "a.gif", { type: "image/gif" }));
    expect(screen.getByText(MENSAGENS_IMAGEM.tipoInvalido)).toHaveClass("text-erro");

    await usuario.upload(
      seletorArquivo(),
      new File([new Uint8Array(TAMANHO_MAXIMO_IMAGEM + 1)], "a.jpg", { type: "image/jpeg" }),
    );
    expect(screen.getByText(MENSAGENS_IMAGEM.grande)).toHaveClass("text-erro");
    expect(enviarImagemSimulado).not.toHaveBeenCalled();
  });

  it("mostra a falha do envio e mantém o link que já estava", async () => {
    const usuario = userEvent.setup();
    enviarImagemSimulado.mockResolvedValueOnce({ erro: MENSAGENS_IMAGEM.falhaEnvio });
    renderizar("https://res.cloudinary.com/demo/antiga.png");

    await usuario.upload(seletorArquivo(), new File(["x"], "poste.png", { type: "image/png" }));

    expect(await screen.findByText(MENSAGENS_IMAGEM.falhaEnvio)).toHaveClass("text-erro");
    expect(screen.getByLabelText(/Link da foto/)).toHaveValue("https://res.cloudinary.com/demo/antiga.png");
  });

  it("mostra a falha quando o servidor nem responde", async () => {
    const usuario = userEvent.setup();
    enviarImagemSimulado.mockRejectedValueOnce(new Error("Failed to fetch"));
    renderizar();

    await usuario.upload(seletorArquivo(), new File(["x"], "poste.png", { type: "image/png" }));

    expect(await screen.findByText(MENSAGENS_IMAGEM.falhaEnvio)).toBeInTheDocument();
  });

  it("aceita o link colado e só mostra a prévia de links http(s)", async () => {
    const usuario = userEvent.setup();
    renderizar();

    await usuario.type(screen.getByLabelText(/Link da foto/), "foto.png");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();

    await usuario.clear(screen.getByLabelText(/Link da foto/));
    await usuario.type(screen.getByLabelText(/Link da foto/), "https://exemplo.com/foto.png");
    expect(screen.getByRole("img", { name: "Prévia: Link da foto" })).toBeInTheDocument();
  });

  it("link digitado antes de a página carregar é lido quando ela fica pronta, e não volta ao valor antigo", async () => {
    // Roda antes do campo ficar pronto: faz o papel de quem digita com a página ainda carregando.
    function ComLinkDigitadoAntes() {
      useLayoutEffect(() => {
        (document.getElementById("foto") as HTMLInputElement).value = LINK_ENVIADO;
      }, []);
      return (
        <form>
          <CampoImagem id="foto" nome="linkFoto" rotulo="Link da foto" opcional valorInicial="https://exemplo.com/antiga.png" />
        </form>
      );
    }
    const usuario = userEvent.setup();
    render(<ComLinkDigitadoAntes />);

    await vi.waitFor(() => expect(screen.getByRole("img", { name: "Prévia: Link da foto" })).toHaveAttribute("src", LINK_ENVIADO));
    // Um novo desenho da tela (aqui, a falha de um envio) não pode trazer o link antigo de volta.
    enviarImagemSimulado.mockResolvedValue({ erro: MENSAGENS_IMAGEM.falhaEnvio });
    await usuario.upload(seletorArquivo(), new File(["x"], "foto.png", { type: "image/png" }));
    expect(await screen.findByText(MENSAGENS_IMAGEM.falhaEnvio)).toBeInTheDocument();
    expect(screen.getByLabelText(/Link da foto/)).toHaveValue(LINK_ENVIADO);
  });
});
