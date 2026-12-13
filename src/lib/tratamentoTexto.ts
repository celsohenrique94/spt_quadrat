// Tratamentos aplicados no servidor antes de gravar (docs/banco-de-dados.md, seção 2).

// Teclados e cópias de outros programas podem mandar "á" como "a" + acento separado (NFD).
// Juntar tudo (NFC) antes de tratar evita que o acento solto seja visto como fim de palavra
// pelo Título ("água" virando "ÁGua") e que o mesmo texto seja gravado de dois jeitos.
function juntarAcentos(texto: string) {
  return texto.normalize("NFC");
}

export function removerAcentos(texto: string) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// Equivale ao " ".join(texto.split()) do Python.
export function tratarLimpeza(texto: string) {
  return juntarAcentos(texto).trim().split(/\s+/).join(" ");
}

function possuiMaiusculaMinuscula(caractere: string) {
  return caractere.toLowerCase() !== caractere.toUpperCase();
}

// Igual ao str.isupper() do Python: tem letra e nenhuma está em minúscula ("GNSS", "3D", "PV-GÁS").
function digitadaEmMaiusculas(palavra: string) {
  return /\p{Lu}/u.test(palavra) && !/\p{Ll}/u.test(palavra);
}

// Igual ao str.title() do Python: maiúscula em toda letra que vem depois de algo que não é letra
// ("meio-fio" → "Meio-Fio", "d'água" → "D'Água", "3d" → "3D") e minúscula no resto.
function aplicarTitleDoPython(palavra: string) {
  let anteriorEraLetra = false;
  let resultado = "";
  for (const caractere of palavra) {
    if (possuiMaiusculaMinuscula(caractere)) {
      resultado += anteriorEraLetra ? caractere.toLowerCase() : caractere.toUpperCase();
      anteriorEraLetra = true;
    } else {
      resultado += caractere;
      anteriorEraLetra = false;
    }
  }
  return resultado;
}

// Regra combinada: title() do Python, exceto nas palavras digitadas inteiras em maiúsculas.
export function tratarTitulo(texto: string) {
  return tratarLimpeza(texto)
    .split(" ")
    .map((palavra) => (digitadaEmMaiusculas(palavra) ? palavra : aplicarTitleDoPython(palavra)))
    .join(" ");
}

export function tratarMaiusculas(texto: string) {
  return tratarLimpeza(texto).toUpperCase();
}

// Códigos não têm acento: " pv-gás " → "PV GAS".
export function tratarPadraoCodigo(texto: string) {
  return removerAcentos(tratarLimpeza(texto.replace(/[-_]/g, " "))).toUpperCase();
}

// Para textos longos: não junta as linhas do meio, para não emendar parágrafos.
export function tratarSoAsPontas(texto: string) {
  return juntarAcentos(texto).trim();
}

export function gerarSlug(texto: string) {
  return removerAcentos(juntarAcentos(texto))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
