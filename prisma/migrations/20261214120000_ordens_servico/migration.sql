-- CreateEnum
CREATE TYPE "situacao_ordem_servico" AS ENUM ('EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA');

-- CreateTable
CREATE TABLE "tipos_servico" (
    "id" SMALLSERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,

    CONSTRAINT "tipos_servico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id" SMALLSERIAL NOT NULL,
    "cpf_cnpj" VARCHAR(14) NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "contato" VARCHAR(100),
    "telefone" VARCHAR(11),
    "email" VARCHAR(254),

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enderecos" (
    "id" SMALLSERIAL NOT NULL,
    "endereco" VARCHAR(100) NOT NULL,
    "bairro" VARCHAR(50) NOT NULL,
    "cidade" VARCHAR(100) NOT NULL,
    "uf" CHAR(2) NOT NULL,
    "cep" CHAR(8) NOT NULL,
    "endereco_padronizado" VARCHAR(300) NOT NULL,

    CONSTRAINT "enderecos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ordens_servico" (
    "id" SMALLSERIAL NOT NULL,
    "cliente_id" SMALLINT NOT NULL,
    "endereco_id" SMALLINT NOT NULL,
    "tipo_servico_id" SMALLINT NOT NULL,
    "data_inicio" DATE NOT NULL,
    "prazo_dias" SMALLINT NOT NULL,
    "tempo_servico_dias" SMALLINT,
    "equipe" VARCHAR(150) NOT NULL,
    "descricao" TEXT NOT NULL,
    "observacao" TEXT,
    "situacao" "situacao_ordem_servico" NOT NULL DEFAULT 'EM_ANDAMENTO',
    "copia_final" JSONB,

    CONSTRAINT "ordens_servico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ordens_servico_equipamentos" (
    "ordem_servico_id" SMALLINT NOT NULL,
    "categoria_equipamento_id" SMALLINT NOT NULL,

    CONSTRAINT "ordens_servico_equipamentos_pkey" PRIMARY KEY ("ordem_servico_id","categoria_equipamento_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipos_servico_slug" ON "tipos_servico"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_clientes_cpf_cnpj" ON "clientes"("cpf_cnpj");

-- CreateIndex
CREATE UNIQUE INDEX "uq_enderecos_endereco_padronizado" ON "enderecos"("endereco_padronizado");

-- CreateIndex
CREATE INDEX "idx_ordens_servico_cliente" ON "ordens_servico"("cliente_id");

-- AddForeignKey
ALTER TABLE "ordens_servico" ADD CONSTRAINT "fk_ordens_servico_cliente" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordens_servico" ADD CONSTRAINT "fk_ordens_servico_endereco" FOREIGN KEY ("endereco_id") REFERENCES "enderecos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordens_servico" ADD CONSTRAINT "fk_ordens_servico_tipo_servico" FOREIGN KEY ("tipo_servico_id") REFERENCES "tipos_servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordens_servico_equipamentos" ADD CONSTRAINT "fk_ordens_servico_equipamentos_ordem_servico" FOREIGN KEY ("ordem_servico_id") REFERENCES "ordens_servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordens_servico_equipamentos" ADD CONSTRAINT "fk_ordens_servico_equipamentos_categoria_equipamento" FOREIGN KEY ("categoria_equipamento_id") REFERENCES "categorias_equipamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------- Escrito à mão: o Prisma não gera CHECK ----------

-- AddCheck: campos de texto não vazios
ALTER TABLE "tipos_servico" ADD CONSTRAINT "chk_tipos_servico_nome_preenchido" CHECK (LENGTH(TRIM("nome")) > 0);
ALTER TABLE "tipos_servico" ADD CONSTRAINT "chk_tipos_servico_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "clientes" ADD CONSTRAINT "chk_clientes_nome_preenchido" CHECK (LENGTH(TRIM("nome")) > 0);
ALTER TABLE "clientes" ADD CONSTRAINT "chk_clientes_contato_preenchido" CHECK (LENGTH(TRIM("contato")) > 0);
ALTER TABLE "clientes" ADD CONSTRAINT "chk_clientes_email_preenchido" CHECK (LENGTH(TRIM("email")) > 0);

-- AddCheck: só números (CPF tem 11 dígitos, CNPJ 14; telefone é DDD + 8 ou 9 dígitos)
ALTER TABLE "clientes" ADD CONSTRAINT "chk_clientes_cpf_cnpj_formato" CHECK ("cpf_cnpj" ~ '^([0-9]{11}|[0-9]{14})$');
ALTER TABLE "clientes" ADD CONSTRAINT "chk_clientes_telefone_formato" CHECK ("telefone" ~ '^[0-9]{10,11}$');

-- AddCheck: campos de texto não vazios
ALTER TABLE "enderecos" ADD CONSTRAINT "chk_enderecos_endereco_preenchido" CHECK (LENGTH(TRIM("endereco")) > 0);
ALTER TABLE "enderecos" ADD CONSTRAINT "chk_enderecos_bairro_preenchido" CHECK (LENGTH(TRIM("bairro")) > 0);
ALTER TABLE "enderecos" ADD CONSTRAINT "chk_enderecos_cidade_preenchido" CHECK (LENGTH(TRIM("cidade")) > 0);
ALTER TABLE "enderecos" ADD CONSTRAINT "chk_enderecos_endereco_padronizado_preenchido" CHECK (LENGTH(TRIM("endereco_padronizado")) > 0);

-- AddCheck: CEP só com os 8 números; UF entre as 27 siglas
ALTER TABLE "enderecos" ADD CONSTRAINT "chk_enderecos_cep_formato" CHECK ("cep" ~ '^[0-9]{8}$');
ALTER TABLE "enderecos" ADD CONSTRAINT "chk_enderecos_uf_valida" CHECK ("uf" IN ('AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'));

-- AddCheck: campos de texto não vazios
ALTER TABLE "ordens_servico" ADD CONSTRAINT "chk_ordens_servico_equipe_preenchido" CHECK (LENGTH(TRIM("equipe")) > 0);
ALTER TABLE "ordens_servico" ADD CONSTRAINT "chk_ordens_servico_descricao_preenchido" CHECK (LENGTH(TRIM("descricao")) > 0);
ALTER TABLE "ordens_servico" ADD CONSTRAINT "chk_ordens_servico_observacao_preenchido" CHECK (LENGTH(TRIM("observacao")) > 0);

-- AddCheck: prazo e tempo de serviço em dias corridos, maiores que zero
ALTER TABLE "ordens_servico" ADD CONSTRAINT "chk_ordens_servico_prazo_dias_positivo" CHECK ("prazo_dias" > 0);
ALTER TABLE "ordens_servico" ADD CONSTRAINT "chk_ordens_servico_tempo_servico_dias_positivo" CHECK ("tempo_servico_dias" > 0);

-- AddCheck: o tempo de serviço existe só na OS concluída
ALTER TABLE "ordens_servico" ADD CONSTRAINT "chk_ordens_servico_tempo_servico_conforme_situacao" CHECK (("situacao" = 'CONCLUIDA') = ("tempo_servico_dias" IS NOT NULL));

-- AddCheck: a cópia final existe só na OS finalizada (concluída ou cancelada), e é um objeto JSON
ALTER TABLE "ordens_servico" ADD CONSTRAINT "chk_ordens_servico_copia_final_conforme_situacao" CHECK (("situacao" = 'EM_ANDAMENTO') = ("copia_final" IS NULL));
ALTER TABLE "ordens_servico" ADD CONSTRAINT "chk_ordens_servico_copia_final_objeto" CHECK (jsonb_typeof("copia_final") = 'object');
