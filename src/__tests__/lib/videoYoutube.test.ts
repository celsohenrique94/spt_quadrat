import { describe, expect, it } from "vitest";
import { idVideoYoutube } from "@/lib/videoYoutube";

describe("idVideoYoutube", () => {
  it.each([
    "https://youtu.be/dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ?si=compartilhado",
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=42s",
    "https://youtube.com/shorts/dQw4w9WgXcQ",
    "https://www.youtube.com/embed/dQw4w9WgXcQ",
    "https://www.youtube.com/live/dQw4w9WgXcQ",
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
  ])("reconhece %s", (link) => {
    expect(idVideoYoutube(link)).toBe("dQw4w9WgXcQ");
  });

  it.each([
    ["link de outro site", "https://vimeo.com/123456"],
    ["Google Drive", "https://drive.google.com/file/d/abc/view"],
    ["domínio que só imita o YouTube", "https://youtube.com.golpe.dev/watch?v=dQw4w9WgXcQ"],
    ["canal, sem vídeo", "https://www.youtube.com/@quadrat"],
    ["id com tamanho errado", "https://youtu.be/curto"],
    ["id com caractere que quebraria o endereço do player", "https://www.youtube.com/watch?v=dQw4w9W%22Xcq"],
    ["texto que não é link", "assistir no youtube"],
  ])("não reconhece %s", (_caso, link) => {
    expect(idVideoYoutube(link)).toBeNull();
  });
});
