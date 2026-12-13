import { act, screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

interface AcaoSimulada {
  mock: { results: { value: unknown }[] };
}

// Clica em Salvar e espera a resposta da ação dentro do act do React. Com muitos arquivos de teste
// rodando em paralelo, a resposta podia chegar fora do act e ficar parada até o próximo act, e a tela
// não mostrava o resultado. Isso só acontece nos testes: o navegador não tem essa fila.
export async function salvarEAguardarResposta(usuario: UserEvent, acao: AcaoSimulada) {
  await usuario.click(screen.getByRole("button", { name: "Salvar" }));
  await act(async () => {
    await acao.mock.results.at(-1)?.value;
  });
}
