// Único registro gravado direto no banco de testes antes de o servidor subir. Se ele aparece no site,
// o site está lendo o banco de testes (e não o real).
export const MARCADOR_BANCO_TESTES = {
  codigo: "PTO BUS",
  nome: "Ponto de Ônibus",
  slug: "ponto-de-onibus",
  descricao: "Marcador do banco de testes do E2E.",
};

export const ARQUIVO_LOGIN_ADMIN = "e2e/.autenticacao/admin.json";
