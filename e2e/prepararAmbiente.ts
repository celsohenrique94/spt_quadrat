import { clerkSetup } from "@clerk/testing/playwright";
import { Client } from "pg";
import { MARCADOR_BANCO_TESTES } from "./dadosIniciais";

// O usuário da conexão do Supabase é "postgres.<id do projeto>": é ele que diz qual projeto é.
function projetoDoBanco(endereco: string) {
  return new URL(endereco).username;
}

// Trava de segurança: os testes apagam tudo no banco. Só seguem se as chaves de teste existem e não são
// as do banco real.
function conferirBancoDeTestes() {
  const { DATABASE_URL_TESTES, DIRECT_URL_TESTES, DATABASE_URL, DIRECT_URL } = process.env;
  if (!DATABASE_URL_TESTES || !DIRECT_URL_TESTES) {
    throw new Error("Defina DATABASE_URL_TESTES e DIRECT_URL_TESTES (banco de testes) antes de rodar o E2E.");
  }
  const projetoTestes = projetoDoBanco(DIRECT_URL_TESTES);
  if (projetoDoBanco(DATABASE_URL_TESTES) !== projetoTestes) {
    throw new Error("DATABASE_URL_TESTES e DIRECT_URL_TESTES apontam para projetos diferentes.");
  }
  const projetosReais = [DATABASE_URL, DIRECT_URL].filter(Boolean).map((endereco) => projetoDoBanco(endereco!));
  if (projetosReais.includes(projetoTestes)) {
    throw new Error("O banco de testes é o mesmo do site. O E2E não roda no banco real.");
  }
  return DIRECT_URL_TESTES;
}

async function limparEGravarMarcador(endereco: string) {
  const banco = new Client({ connectionString: endereco });
  await banco.connect();
  try {
    const { rows } = await banco.query<{ tabela: string }>(
      `select quote_ident(table_name) as tabela from information_schema.tables
       where table_schema = 'public' and table_type = 'BASE TABLE' and table_name <> '_prisma_migrations'`,
    );
    await banco.query("begin");
    await banco.query(`truncate ${rows.map(({ tabela }) => tabela).join(", ")} restart identity cascade`);
    const tipo = await banco.query<{ id: number }>(
      "insert into tipos_elemento (nome, slug) values ('Ponto', 'ponto') returning id",
    );
    const categoria = await banco.query<{ id: number }>(
      "insert into categorias_elemento (nome, slug) values ('Mobiliário Urbano', 'mobiliario-urbano') returning id",
    );
    await banco.query(
      `insert into elementos_campo (codigo, nome, slug, tipo_elemento_id, categoria_elemento_id, descricao)
       values ($1, $2, $3, $4, $5, $6)`,
      [
        MARCADOR_BANCO_TESTES.codigo,
        MARCADOR_BANCO_TESTES.nome,
        MARCADOR_BANCO_TESTES.slug,
        tipo.rows[0].id,
        categoria.rows[0].id,
        MARCADOR_BANCO_TESTES.descricao,
      ],
    );
    await banco.query("commit");
  } catch (erro) {
    await banco.query("rollback");
    throw erro;
  } finally {
    await banco.end();
  }
}

export default async function prepararAmbiente() {
  await limparEGravarMarcador(conferirBancoDeTestes());
  // Pega no Clerk o token que deixa os testes entrarem sem cair na proteção contra robôs.
  await clerkSetup();
}
