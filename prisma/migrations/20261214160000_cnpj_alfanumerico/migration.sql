-- ---------- Escrito à mão: o Prisma não gera CHECK ----------

-- AlterCheck: aceita o CNPJ alfanumérico (emitido pela Receita desde julho de 2026): 12 posições com números ou
-- letras maiúsculas e 2 dígitos verificadores numéricos. CPF (11 números) e CNPJ só com números continuam valendo.
ALTER TABLE "clientes" DROP CONSTRAINT "chk_clientes_cpf_cnpj_formato";
ALTER TABLE "clientes" ADD CONSTRAINT "chk_clientes_cpf_cnpj_formato" CHECK ("cpf_cnpj" ~ '^([0-9]{11}|[0-9A-Z]{12}[0-9]{2})$');
