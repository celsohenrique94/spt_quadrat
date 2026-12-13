import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { MenuRegistrarEditar } from "@/components/MenuRegistrarEditar";

export default function AdminElementosPage() {
  return (
    <div className="flex flex-col gap-10">
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Elementos"
        descricao="Gerencie códigos, orientações de campo e padrões de desenho utilizados no SPT."
      />
      <MenuRegistrarEditar caminhoBase="/admin/elementos" titulo="Elementos" />
    </div>
  );
}
