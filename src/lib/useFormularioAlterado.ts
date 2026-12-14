import { useEffect, useRef, useState } from "react";

// O que o formulário enviaria, num texto só. Espaços nas pontas não contam como alteração. Arquivos não entram:
// o campo de imagem envia só o link.
function lerFormulario(formulario: HTMLFormElement) {
  return [...new FormData(formulario)]
    .filter((entrada): entrada is [string, string] => typeof entrada[1] === "string")
    .map(([campo, valor]) => `${campo}=${valor.trim()}`)
    .join("\n");
}

// Diz se algum campo já não mostra o valor com que foi desenhado. Select sem opção marcada no HTML não dá para
// conferir e fica de fora.
function algumCampoMexido(formulario: HTMLFormElement) {
  return [...formulario.elements].some((campo) => {
    if (campo instanceof HTMLInputElement && (campo.type === "checkbox" || campo.type === "radio")) {
      return campo.checked !== campo.defaultChecked;
    }
    if (campo instanceof HTMLInputElement || campo instanceof HTMLTextAreaElement) {
      return campo.value !== campo.defaultValue;
    }
    if (campo instanceof HTMLSelectElement) {
      const opcoes = [...campo.options];
      return (
        opcoes.some((opcao) => opcao.defaultSelected) && opcoes.some((opcao) => opcao.selected !== opcao.defaultSelected)
      );
    }
    return false;
  });
}

// Só no Editar: diz se o formulário está diferente do registro gravado, para o Salvar não mandar o mesmo
// registro de novo ao banco. Mudar e desfazer volta a contar como "sem alteração".
//
// A foto do registro gravado é tirada no primeiro toque no formulário (foco ou clique): nessa hora todos os
// campos já mostram o registro, inclusive os que se preenchem depois de aparecer (passos, selects encadeados).
// Trocar de registro ou salvar com sucesso (a página recarrega o registro e ele vem como outro objeto) recomeça.
// A comparação roda a cada digitação e a cada mudança na tela, porque alguns campos são preenchidos sem
// digitação (o link da imagem enviada, os dados do cliente achado pelo CPF/CNPJ). A digitação chega pelo
// onChange do <form> (aoMudarFormulario), dentro do React, para a conferência entrar no mesmo desenho que a
// mudança do campo. Ouvida direto no navegador, ela redesenhava a tela antes de o React ver a digitação, e um
// campo controlado voltava ao valor antigo, perdendo o que foi digitado.
// Com a internet lenta, dá para mexer no formulário antes de esta conferência começar: aí o registro gravado já
// não está na tela para ser fotografado, e o Salvar fica liberado. Isso é percebido por um campo com valor
// diferente do que foi desenhado ou, na primeira conferência, por um campo do formulário que já está em foco
// (num campo controlado, o React atualiza o valor desenhado ao aplicar a digitação feita antes de a página ficar
// pronta). Só na primeira: depois de salvar com Enter, o foco continua no campo, e o bloqueio tem que voltar.
export function useFormularioAlterado(registroSalvo: unknown) {
  const refFormulario = useRef<HTMLFormElement>(null);
  const primeiraConferencia = useRef(true);
  const refConferir = useRef<(() => void) | null>(null);
  // Cada resultado guarda o registro a que se refere. Ao trocar de registro, e também quando chega atrasada uma
  // conferência do registro anterior, a comparação recomeça em "sem alteração".
  const [comparacao, definirComparacao] = useState({ registro: registroSalvo, alterado: false });
  if (comparacao.registro !== registroSalvo) definirComparacao({ registro: registroSalvo, alterado: false });

  useEffect(() => {
    const formulario = refFormulario.current;
    if (!formulario || registroSalvo === undefined) return;
    const campoEmFoco =
      primeiraConferencia.current &&
      document.activeElement?.matches("input, select, textarea") === true &&
      formulario.contains(document.activeElement);
    primeiraConferencia.current = false;
    if (campoEmFoco || algumCampoMexido(formulario)) {
      definirComparacao({ registro: registroSalvo, alterado: true });
      return;
    }
    let gravado: string | null = null;
    const fotografar = () => {
      gravado ??= lerFormulario(formulario);
    };
    const conferir = () => {
      if (gravado === null) return;
      const alterado = lerFormulario(formulario) !== gravado;
      // Mesmo resultado: devolve o estado anterior, para a tela não ser desenhada de novo à toa.
      definirComparacao((anterior) =>
        anterior.registro === registroSalvo && anterior.alterado === alterado
          ? anterior
          : { registro: registroSalvo, alterado },
      );
    };

    refConferir.current = conferir;
    const observador = new MutationObserver(conferir);
    observador.observe(formulario, { subtree: true, childList: true, attributes: true, characterData: true });
    // Na fase de captura, antes de o toque mudar qualquer valor.
    formulario.addEventListener("focusin", fotografar, true);
    formulario.addEventListener("pointerdown", fotografar, true);
    return () => {
      refConferir.current = null;
      observador.disconnect();
      formulario.removeEventListener("focusin", fotografar, true);
      formulario.removeEventListener("pointerdown", fotografar, true);
    };
  }, [registroSalvo]);

  const aoMudarFormulario = () => refConferir.current?.();
  return { refFormulario, alterado: comparacao.alterado, aoMudarFormulario };
}
