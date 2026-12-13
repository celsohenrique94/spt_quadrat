-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "tipos_elemento" (
    "id" SMALLSERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,

    CONSTRAINT "tipos_elemento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias_elemento" (
    "id" SMALLSERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,

    CONSTRAINT "categorias_elemento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "softwares" (
    "id" SMALLSERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,

    CONSTRAINT "softwares_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias_tutorial" (
    "id" SMALLSERIAL NOT NULL,
    "software_id" SMALLINT NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,

    CONSTRAINT "categorias_tutorial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contratos" (
    "id" SMALLSERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,

    CONSTRAINT "contratos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "atividades" (
    "id" SMALLSERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,

    CONSTRAINT "atividades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_arquivo" (
    "id" SMALLSERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,

    CONSTRAINT "tipos_arquivo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias_equipamento" (
    "id" SMALLSERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,

    CONSTRAINT "categorias_equipamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equipamentos" (
    "id" SMALLSERIAL NOT NULL,
    "categoria_equipamento_id" SMALLINT NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,

    CONSTRAINT "equipamentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "elementos_campo" (
    "id" SMALLSERIAL NOT NULL,
    "codigo" VARCHAR(20) NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "tipo_elemento_id" SMALLINT NOT NULL,
    "categoria_elemento_id" SMALLINT NOT NULL,
    "descricao" TEXT,
    "link_foto" TEXT,
    "link_video" TEXT,
    "observacao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "elementos_campo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "representacoes_desenho" (
    "id" SMALLSERIAL NOT NULL,
    "elemento_campo_id" SMALLINT NOT NULL,
    "descricao" TEXT,
    "link_simbolo" TEXT,
    "link_video" TEXT,
    "observacao" TEXT,

    CONSTRAINT "representacoes_desenho_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tutoriais" (
    "id" SMALLSERIAL NOT NULL,
    "categoria_tutorial_id" SMALLINT NOT NULL,
    "rotulo" VARCHAR(100) NOT NULL,
    "titulo" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "comando" VARCHAR(250),
    "descricao" TEXT NOT NULL,
    "link_video" TEXT,
    "passos" JSONB NOT NULL,
    "observacao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tutoriais_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "procedimentos_equipamento" (
    "id" SMALLSERIAL NOT NULL,
    "equipamento_id" SMALLINT NOT NULL,
    "titulo" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "descricao" TEXT NOT NULL,
    "software" VARCHAR(50),
    "versao_software" VARCHAR(20),
    "passos" JSONB NOT NULL,
    "observacao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "procedimentos_equipamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "templates_materiais" (
    "id" SMALLSERIAL NOT NULL,
    "contrato_id" SMALLINT NOT NULL,
    "atividade_id" SMALLINT NOT NULL,
    "tipo_arquivo_id" SMALLINT NOT NULL,
    "titulo" VARCHAR(150) NOT NULL,
    "slug" VARCHAR(150) NOT NULL,
    "descricao" TEXT NOT NULL,
    "versao" VARCHAR(20) NOT NULL,
    "link_download" TEXT NOT NULL,
    "observacao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "templates_materiais_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipos_elemento_slug" ON "tipos_elemento"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_categorias_elemento_slug" ON "categorias_elemento"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_softwares_slug" ON "softwares"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_categorias_tutorial_software_slug" ON "categorias_tutorial"("software_id", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_contratos_slug" ON "contratos"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_atividades_slug" ON "atividades"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipos_arquivo_slug" ON "tipos_arquivo"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_categorias_equipamento_slug" ON "categorias_equipamento"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_equipamentos_slug" ON "equipamentos"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_elementos_campo_codigo" ON "elementos_campo"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "uq_elementos_campo_slug" ON "elementos_campo"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_representacoes_desenho_elemento_campo" ON "representacoes_desenho"("elemento_campo_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tutoriais_slug" ON "tutoriais"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_procedimentos_equipamento_equipamento_slug" ON "procedimentos_equipamento"("equipamento_id", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_templates_materiais_slug" ON "templates_materiais"("slug");

-- AddForeignKey
ALTER TABLE "categorias_tutorial" ADD CONSTRAINT "fk_categorias_tutorial_software" FOREIGN KEY ("software_id") REFERENCES "softwares"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipamentos" ADD CONSTRAINT "fk_equipamentos_categoria_equipamento" FOREIGN KEY ("categoria_equipamento_id") REFERENCES "categorias_equipamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "elementos_campo" ADD CONSTRAINT "fk_elementos_campo_tipo_elemento" FOREIGN KEY ("tipo_elemento_id") REFERENCES "tipos_elemento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "elementos_campo" ADD CONSTRAINT "fk_elementos_campo_categoria_elemento" FOREIGN KEY ("categoria_elemento_id") REFERENCES "categorias_elemento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "representacoes_desenho" ADD CONSTRAINT "fk_representacoes_desenho_elemento_campo" FOREIGN KEY ("elemento_campo_id") REFERENCES "elementos_campo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tutoriais" ADD CONSTRAINT "fk_tutoriais_categoria_tutorial" FOREIGN KEY ("categoria_tutorial_id") REFERENCES "categorias_tutorial"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "procedimentos_equipamento" ADD CONSTRAINT "fk_procedimentos_equipamento_equipamento" FOREIGN KEY ("equipamento_id") REFERENCES "equipamentos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "templates_materiais" ADD CONSTRAINT "fk_templates_materiais_contrato" FOREIGN KEY ("contrato_id") REFERENCES "contratos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "templates_materiais" ADD CONSTRAINT "fk_templates_materiais_atividade" FOREIGN KEY ("atividade_id") REFERENCES "atividades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "templates_materiais" ADD CONSTRAINT "fk_templates_materiais_tipo_arquivo" FOREIGN KEY ("tipo_arquivo_id") REFERENCES "tipos_arquivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------- Escrito à mão: o Prisma não gera CHECK ----------

-- AddCheck: campos de texto não vazios
ALTER TABLE "tipos_elemento" ADD CONSTRAINT "chk_tipos_elemento_nome_preenchido" CHECK (LENGTH(TRIM("nome")) > 0);
ALTER TABLE "tipos_elemento" ADD CONSTRAINT "chk_tipos_elemento_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "categorias_elemento" ADD CONSTRAINT "chk_categorias_elemento_nome_preenchido" CHECK (LENGTH(TRIM("nome")) > 0);
ALTER TABLE "categorias_elemento" ADD CONSTRAINT "chk_categorias_elemento_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "softwares" ADD CONSTRAINT "chk_softwares_nome_preenchido" CHECK (LENGTH(TRIM("nome")) > 0);
ALTER TABLE "softwares" ADD CONSTRAINT "chk_softwares_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "categorias_tutorial" ADD CONSTRAINT "chk_categorias_tutorial_nome_preenchido" CHECK (LENGTH(TRIM("nome")) > 0);
ALTER TABLE "categorias_tutorial" ADD CONSTRAINT "chk_categorias_tutorial_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "contratos" ADD CONSTRAINT "chk_contratos_nome_preenchido" CHECK (LENGTH(TRIM("nome")) > 0);
ALTER TABLE "contratos" ADD CONSTRAINT "chk_contratos_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "atividades" ADD CONSTRAINT "chk_atividades_nome_preenchido" CHECK (LENGTH(TRIM("nome")) > 0);
ALTER TABLE "atividades" ADD CONSTRAINT "chk_atividades_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "tipos_arquivo" ADD CONSTRAINT "chk_tipos_arquivo_nome_preenchido" CHECK (LENGTH(TRIM("nome")) > 0);
ALTER TABLE "tipos_arquivo" ADD CONSTRAINT "chk_tipos_arquivo_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "categorias_equipamento" ADD CONSTRAINT "chk_categorias_equipamento_nome_preenchido" CHECK (LENGTH(TRIM("nome")) > 0);
ALTER TABLE "categorias_equipamento" ADD CONSTRAINT "chk_categorias_equipamento_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "equipamentos" ADD CONSTRAINT "chk_equipamentos_nome_preenchido" CHECK (LENGTH(TRIM("nome")) > 0);
ALTER TABLE "equipamentos" ADD CONSTRAINT "chk_equipamentos_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "elementos_campo" ADD CONSTRAINT "chk_elementos_campo_codigo_preenchido" CHECK (LENGTH(TRIM("codigo")) > 0);
ALTER TABLE "elementos_campo" ADD CONSTRAINT "chk_elementos_campo_nome_preenchido" CHECK (LENGTH(TRIM("nome")) > 0);
ALTER TABLE "elementos_campo" ADD CONSTRAINT "chk_elementos_campo_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);
ALTER TABLE "elementos_campo" ADD CONSTRAINT "chk_elementos_campo_descricao_preenchido" CHECK (LENGTH(TRIM("descricao")) > 0);
ALTER TABLE "elementos_campo" ADD CONSTRAINT "chk_elementos_campo_link_foto_preenchido" CHECK (LENGTH(TRIM("link_foto")) > 0);
ALTER TABLE "elementos_campo" ADD CONSTRAINT "chk_elementos_campo_link_video_preenchido" CHECK (LENGTH(TRIM("link_video")) > 0);
ALTER TABLE "elementos_campo" ADD CONSTRAINT "chk_elementos_campo_observacao_preenchido" CHECK (LENGTH(TRIM("observacao")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "representacoes_desenho" ADD CONSTRAINT "chk_representacoes_desenho_descricao_preenchido" CHECK (LENGTH(TRIM("descricao")) > 0);
ALTER TABLE "representacoes_desenho" ADD CONSTRAINT "chk_representacoes_desenho_link_simbolo_preenchido" CHECK (LENGTH(TRIM("link_simbolo")) > 0);
ALTER TABLE "representacoes_desenho" ADD CONSTRAINT "chk_representacoes_desenho_link_video_preenchido" CHECK (LENGTH(TRIM("link_video")) > 0);
ALTER TABLE "representacoes_desenho" ADD CONSTRAINT "chk_representacoes_desenho_observacao_preenchido" CHECK (LENGTH(TRIM("observacao")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "tutoriais" ADD CONSTRAINT "chk_tutoriais_rotulo_preenchido" CHECK (LENGTH(TRIM("rotulo")) > 0);
ALTER TABLE "tutoriais" ADD CONSTRAINT "chk_tutoriais_titulo_preenchido" CHECK (LENGTH(TRIM("titulo")) > 0);
ALTER TABLE "tutoriais" ADD CONSTRAINT "chk_tutoriais_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);
ALTER TABLE "tutoriais" ADD CONSTRAINT "chk_tutoriais_comando_preenchido" CHECK (LENGTH(TRIM("comando")) > 0);
ALTER TABLE "tutoriais" ADD CONSTRAINT "chk_tutoriais_descricao_preenchido" CHECK (LENGTH(TRIM("descricao")) > 0);
ALTER TABLE "tutoriais" ADD CONSTRAINT "chk_tutoriais_link_video_preenchido" CHECK (LENGTH(TRIM("link_video")) > 0);
ALTER TABLE "tutoriais" ADD CONSTRAINT "chk_tutoriais_observacao_preenchido" CHECK (LENGTH(TRIM("observacao")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "procedimentos_equipamento" ADD CONSTRAINT "chk_procedimentos_equipamento_titulo_preenchido" CHECK (LENGTH(TRIM("titulo")) > 0);
ALTER TABLE "procedimentos_equipamento" ADD CONSTRAINT "chk_procedimentos_equipamento_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);
ALTER TABLE "procedimentos_equipamento" ADD CONSTRAINT "chk_procedimentos_equipamento_descricao_preenchido" CHECK (LENGTH(TRIM("descricao")) > 0);
ALTER TABLE "procedimentos_equipamento" ADD CONSTRAINT "chk_procedimentos_equipamento_software_preenchido" CHECK (LENGTH(TRIM("software")) > 0);
ALTER TABLE "procedimentos_equipamento" ADD CONSTRAINT "chk_procedimentos_equipamento_versao_software_preenchido" CHECK (LENGTH(TRIM("versao_software")) > 0);
ALTER TABLE "procedimentos_equipamento" ADD CONSTRAINT "chk_procedimentos_equipamento_observacao_preenchido" CHECK (LENGTH(TRIM("observacao")) > 0);

-- AddCheck: campos de texto não vazios
ALTER TABLE "templates_materiais" ADD CONSTRAINT "chk_templates_materiais_titulo_preenchido" CHECK (LENGTH(TRIM("titulo")) > 0);
ALTER TABLE "templates_materiais" ADD CONSTRAINT "chk_templates_materiais_slug_preenchido" CHECK (LENGTH(TRIM("slug")) > 0);
ALTER TABLE "templates_materiais" ADD CONSTRAINT "chk_templates_materiais_descricao_preenchido" CHECK (LENGTH(TRIM("descricao")) > 0);
ALTER TABLE "templates_materiais" ADD CONSTRAINT "chk_templates_materiais_versao_preenchido" CHECK (LENGTH(TRIM("versao")) > 0);
ALTER TABLE "templates_materiais" ADD CONSTRAINT "chk_templates_materiais_link_download_preenchido" CHECK (LENGTH(TRIM("link_download")) > 0);
ALTER TABLE "templates_materiais" ADD CONSTRAINT "chk_templates_materiais_observacao_preenchido" CHECK (LENGTH(TRIM("observacao")) > 0);

-- AddCheck: pelo menos 1 passo
ALTER TABLE "tutoriais" ADD CONSTRAINT "chk_tutoriais_passos_preenchido" CHECK (jsonb_array_length("passos") > 0);
ALTER TABLE "procedimentos_equipamento" ADD CONSTRAINT "chk_procedimentos_equipamento_passos_preenchido" CHECK (jsonb_array_length("passos") > 0);
