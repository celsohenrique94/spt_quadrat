import { connection } from "next/server";
import { Suspense } from "react";

async function AguardarPedido() {
  await connection();
  return null;
}

// Não mostra nada. Avisa o Next que a página tem uma parte lida na hora do pedido: o título da prévia do link
// depende do item no endereço (?item=...). Com ele, a lista também é montada no servidor já com esse item aberto.
export function MarcadorPedido() {
  return (
    <Suspense fallback={null}>
      <AguardarPedido />
    </Suspense>
  );
}
