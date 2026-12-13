import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { MenuRegistrarEditar } from "@/components/MenuRegistrarEditar";

export default function AdminProcedimentosPage() {
  return (
    <div className="flex flex-col gap-10">
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Procedimentos"
        descricao="Cadastre configurações de equipamentos e etapas operacionais para consulta em campo."
      />
      <MenuRegistrarEditar caminhoBase="/admin/procedimentos" titulo="Procedimentos" />
    </div>
  );
}
