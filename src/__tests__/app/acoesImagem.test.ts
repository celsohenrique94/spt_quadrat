import { beforeEach, describe, expect, it, vi } from "vitest";
import { enviarImagem } from "@/app/admin/acoesImagem";
import { MENSAGENS_IMAGEM, TAMANHO_MAXIMO_IMAGEM } from "@/lib/imagens";
import { sairDoLogin } from "@/__tests__/loginSimulado";

// O Cloudinary é simulado: os testes nunca enviam nada de verdade.
const { cloudinarySimulado } = vi.hoisted(() => ({
  cloudinarySimulado: { config: vi.fn(), uploader: { upload: vi.fn() } },
}));

vi.mock("cloudinary", () => ({ v2: cloudinarySimulado }));

function formularioComArquivo(arquivo: File | string) {
  const dados = new FormData();
  dados.append("imagem", arquivo);
  return dados;
}

describe("enviarImagem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("envia para a pasta imagens e devolve o link seguro", async () => {
    cloudinarySimulado.uploader.upload.mockResolvedValueOnce({
      secure_url: "https://res.cloudinary.com/demo/image/upload/imagens/abc123.png",
    });

    const resultado = await enviarImagem(
      formularioComArquivo(new File(["conteudo"], "poste.png", { type: "image/png" })),
    );

    expect(resultado).toEqual({ link: "https://res.cloudinary.com/demo/image/upload/imagens/abc123.png" });
    const [conteudo, opcoes] = cloudinarySimulado.uploader.upload.mock.calls[0];
    expect(conteudo).toBe(`data:image/png;base64,${Buffer.from("conteudo").toString("base64")}`);
    expect(opcoes).toEqual({ folder: "imagens", resource_type: "image", allowed_formats: ["jpg", "png", "webp"] });
  });

  it("recusa tipo e tamanho errados sem chegar ao Cloudinary", async () => {
    const gif = await enviarImagem(formularioComArquivo(new File(["x"], "a.gif", { type: "image/gif" })));
    const grande = await enviarImagem(
      formularioComArquivo(new File([new Uint8Array(TAMANHO_MAXIMO_IMAGEM + 1)], "a.jpg", { type: "image/jpeg" })),
    );
    const semArquivo = await enviarImagem(formularioComArquivo("não é arquivo"));

    expect(gif).toEqual({ erro: MENSAGENS_IMAGEM.tipoInvalido });
    expect(grande).toEqual({ erro: MENSAGENS_IMAGEM.grande });
    expect(semArquivo).toEqual({ erro: MENSAGENS_IMAGEM.tipoInvalido });
    expect(cloudinarySimulado.uploader.upload).not.toHaveBeenCalled();
  });

  it("quando o Cloudinary recusa ou cai, mostra a mensagem de falha e registra o detalhe no servidor", async () => {
    const registroErro = vi.spyOn(console, "error").mockImplementation(() => {});
    cloudinarySimulado.uploader.upload.mockRejectedValueOnce(new Error("Invalid image file"));

    const resultado = await enviarImagem(formularioComArquivo(new File(["x"], "a.webp", { type: "image/webp" })));

    expect(resultado).toEqual({ erro: MENSAGENS_IMAGEM.falhaEnvio });
    expect(registroErro).toHaveBeenCalledOnce();
    registroErro.mockRestore();
  });
});

describe("enviarImagem — login", () => {
  it("quando a sessão terminou, avisa na tela e não envia nada", async () => {
    vi.clearAllMocks();
    sairDoLogin();

    const resultado = await enviarImagem(formularioComArquivo(new File(["x"], "a.png", { type: "image/png" })));

    expect(resultado).toEqual({ erro: MENSAGENS_IMAGEM.sessaoEncerrada });
    expect(cloudinarySimulado.uploader.upload).not.toHaveBeenCalled();
  });
});
