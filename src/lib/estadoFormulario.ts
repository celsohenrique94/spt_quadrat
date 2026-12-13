// Resposta da ação do servidor para os formulários do admin.
export interface EstadoFormulario {
  situacao: "inicial" | "erro" | "sucesso";
  mensagem?: string;
  erros: Record<string, string>;
  // O que foi digitado volta para a tela quando há erro, para não ter que digitar de novo.
  valores: Record<string, string>;
}

export type ModoFormulario = "registrar" | "editar";

export const ESTADO_INICIAL_FORMULARIO: EstadoFormulario = { situacao: "inicial", erros: {}, valores: {} };

export const MENSAGENS_SUCESSO: Record<ModoFormulario, string> = {
  registrar: "Registro concluído.",
  editar: "Edição concluída.",
};
