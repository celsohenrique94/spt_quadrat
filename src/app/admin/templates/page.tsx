import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { MenuRegistrarEditar } from "@/components/MenuRegistrarEditar";

export default function AdminTemplatesPage() {
  return (
    <div className="flex flex-col gap-10">
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Templates"
        descricao="Cadastre arquivos .DWT e materiais organizados por contrato, atividade e versão."
      />
      <MenuRegistrarEditar caminhoBase="/admin/templates" titulo="Templates" />
    </div>
  );
}
