// Ordem alfabética do português ("Água" junto do "A", maiúsculas e minúsculas juntas),
// que não depende da configuração de ordenação do banco.
export const ordemAlfabetica = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
