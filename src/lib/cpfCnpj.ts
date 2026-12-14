// CPF e CNPJ, inclusive o CNPJ alfanumérico (emitido pela Receita desde julho de 2026: 12 posições com números ou
// letras maiúsculas e 2 dígitos verificadores numéricos).

// Aceita o documento digitado com pontuação ("529.982.247-25", "12.ABC.345/01DE-35") e guarda só números e letras.
export function limparCpfCnpj(texto: string) {
  return texto.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
}

// Valor de cada posição no cálculo da Receita: o código ASCII menos 48 ("0" vale 0, "9" vale 9, "A" vale 17).
function valorPosicao(caractere: string) {
  return caractere.charCodeAt(0) - 48;
}

function somaPonderada(caracteres: string, pesos: number[]) {
  return [...caracteres].reduce((soma, caractere, posicao) => soma + valorPosicao(caractere) * pesos[posicao], 0);
}

// Documentos com todos os caracteres iguais ("111.111.111-11") passam no cálculo, mas não existem.
function todosIguais(documento: string) {
  return [...documento].every((caractere) => caractere === documento[0]);
}

function digitoCpf(base: string) {
  const pesos = Array.from({ length: base.length }, (_, posicao) => base.length + 1 - posicao);
  const resto = (somaPonderada(base, pesos) * 10) % 11;
  return resto === 10 ? 0 : resto;
}

function cpfValido(cpf: string) {
  if (!/^\d{11}$/.test(cpf) || todosIguais(cpf)) return false;
  const primeiro = digitoCpf(cpf.slice(0, 9));
  const segundo = digitoCpf(cpf.slice(0, 9) + primeiro);
  return cpf.endsWith(`${primeiro}${segundo}`);
}

// Pesos de 2 a 9, da direita para a esquerda, recomeçando depois do 9.
function pesosCnpj(tamanho: number) {
  return Array.from({ length: tamanho }, (_, posicao) => ((tamanho - 1 - posicao) % 8) + 2);
}

function digitoCnpj(base: string) {
  const resto = somaPonderada(base, pesosCnpj(base.length)) % 11;
  return resto < 2 ? 0 : 11 - resto;
}

function cnpjValido(cnpj: string) {
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || todosIguais(cnpj)) return false;
  const primeiro = digitoCnpj(cnpj.slice(0, 12));
  const segundo = digitoCnpj(cnpj.slice(0, 12) + primeiro);
  return cnpj.endsWith(`${primeiro}${segundo}`);
}

// Recebe o documento já limpo (limparCpfCnpj).
export function cpfCnpjValido(documento: string) {
  return documento.length === 11 ? cpfValido(documento) : cnpjValido(documento);
}
