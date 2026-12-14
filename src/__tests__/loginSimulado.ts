// Login simulado dos testes: o Clerk de verdade precisa das chaves e de conexão. Os testes começam
// logados; um teste chama `sairDoLogin()` para conferir o que acontece com quem não entrou.
export const loginSimulado = { logado: true };

export function sairDoLogin() {
  loginSimulado.logado = false;
}
