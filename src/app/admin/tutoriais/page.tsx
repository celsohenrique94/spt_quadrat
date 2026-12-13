import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { MenuRegistrarEditar } from "@/components/MenuRegistrarEditar";

export default function AdminTutoriaisPage() {
  return (
    <div className="flex flex-col gap-10">
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Tutoriais"
        descricao="Cadastre tutoriais do Civil 3D, do ClickUp e de outros softwares."
      />
      <MenuRegistrarEditar caminhoBase="/admin/tutoriais" titulo="Tutoriais" />
    </div>
  );
}
