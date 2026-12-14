"use client";

import { useActionState, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import {
  AvisoSemCadastro,
  CampoAreaTexto,
  CampoSelecao,
  CampoTexto,
  paraOpcoesSelecao,
} from "@/components/CampoFormulario";
import { CLASSES_BOTAO_ADICIONAR, CLASSES_BOTAO_REMOVER } from "@/components/EditorPassos";
import { RodapeFormulario } from "@/components/RodapeFormulario";
import { cpfCnpjValido, limparCpfCnpj } from "@/lib/cpfCnpj";
import {
  ESTADO_INICIAL_FORMULARIO,
  type EstadoFormulario,
  type ModoFormulario,
} from "@/lib/estadoFormulario";
import type { OpcoesOrdemServico } from "@/lib/leiturasOrdensServico";
import { calcularDataPrazo, formatarData, lerDataIso, SEPARADOR_EQUIPES, UFS } from "@/lib/ordensServico";
import { useFormularioAlterado } from "@/lib/useFormularioAlterado";

interface DadosCliente {
  nome: string;
  contato: string;
  telefone: string;
  email: string;
}

const CLIENTE_VAZIO: DadosCliente = { nome: "", contato: "", telefone: "", email: "" };

interface PropriedadesFormularioOrdemServico {
  acao: (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;
  modo: ModoFormulario;
  opcoes: OpcoesOrdemServico;
  // Procura o cliente já cadastrado com o CPF/CNPJ digitado.
  buscarCliente: (cpfCnpj: string) => Promise<DadosCliente | null>;
  // Só no Editar: a OS como está gravada (mesmo formato dos valores que a ação devolve).
  valoresSalvos?: Record<string, string>;
}

// Só os equipamentos adicionados aparecem e vão para o servidor. Ficam na ordem da lista de opções, e não na
// ordem em que foram adicionados, para que tirar e pôr de novo os mesmos não conte como alteração no Editar.
function CampoEquipamentos({
  opcoes,
  valorInicial,
  erro,
}: {
  opcoes: OpcoesOrdemServico["equipamentos"];
  valorInicial: string;
  erro?: string;
}) {
  const [adicionados, definirAdicionados] = useState(() => valorInicial.split(",").filter(Boolean));
  const [escolhido, definirEscolhido] = useState("");
  const naoAdicionados = opcoes.filter((equipamento) => !adicionados.includes(String(equipamento.id)));

  function adicionar() {
    definirAdicionados([...adicionados, escolhido]);
    definirEscolhido("");
  }

  return (
    <fieldset
      aria-describedby={erro ? "os-equipamentos-erro" : undefined}
      className="flex flex-col gap-2 sm:col-span-2"
    >
      <legend className="mb-1.5 text-sm font-semibold text-tinta">Equipamentos</legend>
      {adicionados.length > 0 && (
        <ul aria-label="Equipamentos adicionados" className="flex flex-col gap-2">
          {opcoes
            .filter((equipamento) => adicionados.includes(String(equipamento.id)))
            .map((equipamento) => (
              <li key={equipamento.id} className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-base text-tinta cursor-pointer">
                  {/* Só para quem preenche: sem nome, não é enviada nem gravada, e não muda o Salvar. */}
                  <input type="checkbox" className="size-4 accent-marca cursor-pointer" />
                  {equipamento.nome}
                </label>
                <input type="hidden" name="equipamentos" value={equipamento.id} />
                <button
                  type="button"
                  aria-label={`Remover ${equipamento.nome}`}
                  onClick={() => definirAdicionados(adicionados.filter((id) => id !== String(equipamento.id)))}
                  className={CLASSES_BOTAO_REMOVER}
                >
                  Remover
                </button>
              </li>
            ))}
        </ul>
      )}
      {opcoes.length === 0 ? (
        <AvisoSemCadastro id="os-equipamentos-aviso" tabela="categorias-equipamento" />
      ) : (
        // Sem nome: a escolha não é enviada, só o que foi adicionado.
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <CampoSelecao
            id="os-equipamento-escolhido"
            rotulo="Equipamento"
            opcoes={paraOpcoesSelecao(naoAdicionados)}
            valor={escolhido}
            aoMudar={definirEscolhido}
          />
          <button
            type="button"
            onClick={adicionar}
            disabled={escolhido === ""}
            className={`h-11 ${CLASSES_BOTAO_ADICIONAR} disabled:opacity-60 disabled:cursor-not-allowed`}
          >
            + Adicionar equipamento
          </button>
        </div>
      )}
      {erro && (
        <p id="os-equipamentos-erro" className="text-sm text-erro">
          {erro}
        </p>
      )}
    </fieldset>
  );
}

interface Equipe {
  chave: number;
  valor: string;
}

// Uma equipe por campo, todas com o nome "equipe": o servidor junta as equipes numa linha cada. O erro de uma
// equipe chega como "equipe.<posição>", e o do limite das equipes juntas, como "equipe".
function CampoEquipes({ valorInicial, erros }: { valorInicial: string; erros: Record<string, string> }) {
  const [equipes, definirEquipes] = useState<Equipe[]>(() =>
    valorInicial.split(SEPARADOR_EQUIPES).map((valor, chave) => ({ chave, valor })),
  );
  const proximaChave = useRef(equipes.length);
  const refEquipes = useRef<HTMLFieldSetElement>(null);
  const ultimaEmBranco = equipes.at(-1)?.valor.trim() === "";

  // Equipe digitada antes de a página carregar (internet lenta): o React não viu a digitação e, ao desenhar a
  // tela de novo, voltaria ao valor antigo. Por isso as equipes são lidas dos campos quando a página fica pronta.
  const lerEquipesDosCampos = useEffectEvent(() => {
    const campos = refEquipes.current?.querySelectorAll<HTMLInputElement>('input[name="equipe"]');
    if (!campos) return;
    const valores = [...campos].map((campo) => campo.value);
    definirEquipes((anteriores) => anteriores.map((equipe, indice) => ({ ...equipe, valor: valores[indice] ?? equipe.valor })));
  });
  useEffect(() => {
    lerEquipesDosCampos();
  }, []);

  function adicionar() {
    definirEquipes([...equipes, { chave: proximaChave.current, valor: "" }]);
    proximaChave.current += 1;
  }

  function mudar(chave: number, valor: string) {
    definirEquipes(equipes.map((equipe) => (equipe.chave === chave ? { ...equipe, valor } : equipe)));
  }

  return (
    <fieldset
      ref={refEquipes}
      aria-describedby={erros.equipe ? "os-equipes-erro" : undefined}
      className="flex flex-col gap-3 sm:col-span-2"
    >
      <legend className="mb-1.5 text-sm font-semibold text-tinta">Equipes</legend>
      {equipes.map((equipe, indice) => (
        <div key={equipe.chave} className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
          <CampoTexto
            id={`os-equipe-${equipe.chave}`}
            nome="equipe"
            rotulo={`Equipe ${indice + 1}`}
            exemplo={indice === 0 ? "Ex.: João e Pedro" : undefined}
            valor={equipe.valor}
            aoMudar={(valor) => mudar(equipe.chave, valor)}
            erro={erros[`equipe.${indice}`]}
          />
          {/* Com um campo só não há o que remover. */}
          {equipes.length > 1 && (
            // No computador, desce a altura do rótulo do campo (20px + 6px) e tem a altura dele, para ficar na linha.
            <button
              type="button"
              aria-label={`Remover equipe ${indice + 1}`}
              onClick={() => definirEquipes(equipes.filter((outra) => outra.chave !== equipe.chave))}
              className={`h-11.5 sm:mt-6.5 ${CLASSES_BOTAO_REMOVER}`}
            >
              Remover
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={adicionar}
        disabled={ultimaEmBranco}
        className={`self-start ${CLASSES_BOTAO_ADICIONAR} disabled:opacity-60 disabled:cursor-not-allowed`}
      >
        + Adicionar equipe
      </button>
      {erros.equipe && (
        <p id="os-equipes-erro" className="text-sm text-erro">
          {erros.equipe}
        </p>
      )}
    </fieldset>
  );
}

function SecaoFormulario({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <legend className="mb-3 text-base font-semibold text-tinta">{titulo}</legend>
      {children}
    </fieldset>
  );
}

// Data-limite enquanto a pessoa digita: só aparece com a data e o prazo preenchidos certo.
function textoDataLimite(dataInicio: string, prazoDias: string) {
  const prazo = Number(prazoDias.trim());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataInicio) || !/^\d+$/.test(prazoDias.trim()) || prazo < 1) return null;
  const inicio = lerDataIso(dataInicio);
  if (Number.isNaN(inicio.getTime())) return null;
  return formatarData(calcularDataPrazo(inicio, prazo));
}

export function FormularioOrdemServico({
  acao,
  modo,
  opcoes,
  buscarCliente,
  valoresSalvos = {},
}: PropriedadesFormularioOrdemServico) {
  const [estado, enviar, enviando] = useActionState(acao, ESTADO_INICIAL_FORMULARIO);
  const erros = estado.situacao === "erro" ? estado.erros : {};
  // No Registrar o padrão {} seria um objeto novo a cada desenho da tela: só o Editar tem registro gravado.
  const { refFormulario, alterado, aoMudarFormulario } = useFormularioAlterado(modo === "editar" ? valoresSalvos : undefined);

  // Depois de um envio, o React limpa o formulário e o refaz com os valores iniciais: por isso o que
  // foi digitado volta como valor inicial quando há erro.
  function valorInicial(campo: string) {
    return (estado.situacao === "erro" ? estado.valores[campo] : valoresSalvos[campo]) ?? "";
  }

  // Campos que outra parte da tela também muda: o cliente (preenchido pela busca) e a data e o prazo (data-limite).
  const [cliente, definirCliente] = useState<DadosCliente>({
    nome: valoresSalvos.nome ?? "",
    contato: valoresSalvos.contato ?? "",
    telefone: valoresSalvos.telefone ?? "",
    email: valoresSalvos.email ?? "",
  });
  const [clienteEncontrado, definirClienteEncontrado] = useState(false);
  // No Editar, os dados do cliente começam com os da OS gravada: ao trocar o documento, eles são de outro cliente.
  const clienteDaOsGravada = useRef(modo === "editar");
  const [buscaFalhou, definirBuscaFalhou] = useState(false);
  const [dataInicio, definirDataInicio] = useState(valoresSalvos.dataInicio ?? "");
  const [prazoDias, definirPrazoDias] = useState(valoresSalvos.prazoDias ?? "");
  // Último documento procurado: sair do campo de novo sem mudar o documento não apaga o que foi editado no cliente.
  const documentoProcurado = useRef(limparCpfCnpj(valoresSalvos.cpfCnpj ?? ""));
  // Os dados do cliente só são liberados com um documento válido cuja busca já terminou: a busca troca o que
  // estiver neles pelos do cadastro. No Editar, o documento gravado já vem conferido.
  const [documentoDigitado, definirDocumentoDigitado] = useState(documentoProcurado.current);
  const [documentoConferido, definirDocumentoConferido] = useState(modo === "editar" ? documentoProcurado.current : "");
  const clienteLiberado = cpfCnpjValido(documentoDigitado) && documentoDigitado === documentoConferido;

  // A busca já roda quando o documento fica completo, sem esperar a pessoa sair do campo.
  function mudarDocumento(cpfCnpjDigitado: string) {
    const documento = limparCpfCnpj(cpfCnpjDigitado);
    definirDocumentoDigitado(documento);
    if (cpfCnpjValido(documento)) void procurarCliente(cpfCnpjDigitado);
  }

  // Campos digitados antes de a página carregar (internet lenta): o React pode não ter visto a digitação e, ao
  // desenhar a tela de novo, voltaria aos valores antigos, apagando o que foi digitado. Por isso os campos
  // controlados são lidos da tela quando a página fica pronta.
  const lerCamposDigitadosAntes = useEffectEvent(() => {
    const formulario = refFormulario.current;
    if (!formulario) return;
    const valorNaTela = (campo: string) => {
      const elemento = formulario.elements.namedItem(campo);
      return elemento instanceof HTMLInputElement ? elemento.value : "";
    };
    definirCliente({
      nome: valorNaTela("nome"),
      contato: valorNaTela("contato"),
      telefone: valorNaTela("telefone"),
      email: valorNaTela("email"),
    });
    definirDataInicio(valorNaTela("dataInicio"));
    definirPrazoDias(valorNaTela("prazoDias"));
    mudarDocumento(valorNaTela("cpfCnpj"));
  });
  useEffect(() => {
    lerCamposDigitadosAntes();
  }, []);

  async function procurarCliente(cpfCnpjDigitado: string) {
    const documento = limparCpfCnpj(cpfCnpjDigitado);
    if (documento === documentoProcurado.current) return;
    documentoProcurado.current = documento;
    // Os dados preenchidos pela busca são do documento anterior: não podem ser gravados como de outro cliente.
    if (clienteEncontrado || clienteDaOsGravada.current) definirCliente(CLIENTE_VAZIO);
    clienteDaOsGravada.current = false;
    definirClienteEncontrado(false);
    definirBuscaFalhou(false);
    if (!cpfCnpjValido(documento)) return;
    let encontrado: DadosCliente | null;
    try {
      encontrado = await buscarCliente(documento);
    } catch {
      // Banco ou rede fora do ar: a OS ainda pode ser salva, com os dados digitados.
      if (documento === documentoProcurado.current) {
        definirBuscaFalhou(true);
        definirDocumentoConferido(documento);
      }
      return;
    }
    // A resposta chegou depois de outro documento ser digitado: vale só a busca mais recente.
    if (documento !== documentoProcurado.current) return;
    definirDocumentoConferido(documento);
    if (!encontrado) return;
    definirCliente(encontrado);
    definirClienteEncontrado(true);
  }

  function mudarCliente(campo: keyof DadosCliente) {
    return (valor: string) => definirCliente((anterior) => ({ ...anterior, [campo]: valor }));
  }

  const dataLimite = textoDataLimite(dataInicio, prazoDias);

  return (
    <form
      ref={refFormulario}
      onChange={aoMudarFormulario}
      action={enviar}
      noValidate
      className="flex flex-col p-5 gap-5 bg-superficie border border-linha rounded-lg sm:p-8"
    >
      {modo === "editar" && <input type="hidden" name="id" value={valoresSalvos.id} />}

      {/* A chave recria os campos depois de salvar, para mostrar os valores certos. */}
      <div key={estado.situacao} className="flex flex-col gap-8">
        <SecaoFormulario titulo="Cliente">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <CampoTexto
              id="os-cpf-cnpj"
              nome="cpfCnpj"
              rotulo="CPF ou CNPJ"
              exemplo="Ex.: 529.982.247-25"
              valorInicial={valorInicial("cpfCnpj")}
              aoMudar={mudarDocumento}
              aoSair={procurarCliente}
              erro={erros.cpfCnpj}
            />
            {!cpfCnpjValido(documentoDigitado) && (
              <p className="text-sm text-suave">Preencha o CPF ou CNPJ para liberar os dados do cliente.</p>
            )}
            {clienteEncontrado && (
              <p aria-live="polite" className="text-sm text-marca">
                Cliente já cadastrado: os dados foram preenchidos. Se mudar algo, o cadastro dele é atualizado.
              </p>
            )}
            {buscaFalhou && (
              <p aria-live="polite" className="text-sm text-suave">
                Não foi possível conferir agora se o cliente já está cadastrado. Preencha os dados normalmente.
              </p>
            )}
          </div>
          <CampoTexto
            id="os-nome"
            nome="nome"
            rotulo="Nome ou razão social"
            valor={cliente.nome}
            aoMudar={mudarCliente("nome")}
            bloqueado={!clienteLiberado}
            erro={erros.nome}
            ocupaLinhaInteira
          />
          <CampoTexto
            id="os-contato"
            nome="contato"
            rotulo="Contato"
            exemplo="Pessoa que acompanha o serviço"
            opcional
            valor={cliente.contato}
            aoMudar={mudarCliente("contato")}
            bloqueado={!clienteLiberado}
            erro={erros.contato}
          />
          <CampoTexto
            id="os-telefone"
            nome="telefone"
            rotulo="Telefone"
            exemplo="Ex.: (41) 99999-8888"
            opcional
            valor={cliente.telefone}
            aoMudar={mudarCliente("telefone")}
            bloqueado={!clienteLiberado}
            erro={erros.telefone}
          />
          <CampoTexto
            id="os-email"
            nome="email"
            rotulo="E-mail"
            opcional
            valor={cliente.email}
            aoMudar={mudarCliente("email")}
            bloqueado={!clienteLiberado}
            erro={erros.email}
            ocupaLinhaInteira
          />
        </SecaoFormulario>

        <SecaoFormulario titulo="Local do serviço">
          <CampoTexto
            id="os-endereco"
            nome="endereco"
            rotulo="Endereço"
            exemplo="Ex.: Rua XV de Novembro, 100"
            valorInicial={valorInicial("endereco")}
            erro={erros.endereco}
            ocupaLinhaInteira
          />
          <CampoTexto
            id="os-bairro"
            nome="bairro"
            rotulo="Bairro / localidade"
            valorInicial={valorInicial("bairro")}
            erro={erros.bairro}
          />
          <CampoTexto
            id="os-cidade"
            nome="cidade"
            rotulo="Cidade"
            valorInicial={valorInicial("cidade")}
            erro={erros.cidade}
          />
          <CampoSelecao
            id="os-uf"
            nome="uf"
            rotulo="UF"
            opcoes={[...UFS]}
            valorInicial={valorInicial("uf")}
            erro={erros.uf}
          />
          <CampoTexto
            id="os-cep"
            nome="cep"
            rotulo="CEP"
            exemplo="Ex.: 80020-000"
            valorInicial={valorInicial("cep")}
            erro={erros.cep}
          />
        </SecaoFormulario>

        <SecaoFormulario titulo="Serviço">
          <CampoSelecao
            id="os-tipo-servico"
            nome="tipoServicoId"
            rotulo="Tipo de serviço"
            opcoes={paraOpcoesSelecao(opcoes.tiposServico)}
            valorInicial={valorInicial("tipoServicoId")}
            erro={erros.tipoServicoId}
            semCadastro={{ tabela: "tipos-servico" }}
            ocupaLinhaInteira
          />
          <CampoEquipamentos
            opcoes={opcoes.equipamentos}
            valorInicial={valorInicial("equipamentos")}
            erro={erros.equipamentos}
          />
          <CampoEquipes valorInicial={valorInicial("equipe")} erros={erros} />
          <CampoTexto
            id="os-data-inicio"
            nome="dataInicio"
            rotulo="Data de início"
            tipo="date"
            valor={dataInicio}
            aoMudar={definirDataInicio}
            erro={erros.dataInicio}
          />
          <div className="flex flex-col gap-1.5">
            <CampoTexto
              id="os-prazo"
              nome="prazoDias"
              rotulo="Prazo (dias corridos)"
              exemplo="Ex.: 20"
              valor={prazoDias}
              aoMudar={definirPrazoDias}
              erro={erros.prazoDias}
            />
            {dataLimite && (
              <p aria-live="polite" className="text-sm text-suave">
                Data-limite: <strong className="font-semibold text-tinta">{dataLimite}</strong>
              </p>
            )}
          </div>
        </SecaoFormulario>

        <SecaoFormulario titulo="Descrição e observação">
          <CampoAreaTexto
            id="os-descricao"
            nome="descricao"
            rotulo="Descrição"
            exemplo="O que deve ser feito no serviço."
            valorInicial={valorInicial("descricao")}
            erro={erros.descricao}
            ocupaLinhaInteira
          />
          <CampoAreaTexto
            id="os-observacao"
            nome="observacao"
            rotulo="Observação"
            opcional
            valorInicial={valorInicial("observacao")}
            erro={erros.observacao}
            ocupaLinhaInteira
          />
        </SecaoFormulario>
      </div>

      <RodapeFormulario estado={estado} enviando={enviando} semAlteracoes={modo === "editar" && !alterado} />
    </form>
  );
}
