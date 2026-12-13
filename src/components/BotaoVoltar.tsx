import Link from "next/link";
import { IconeSetaEsquerda } from "@/components/Icones";

export function BotaoVoltar({ caminho }: { caminho: string }) {
  return (
    <Link
      href={caminho}
      className="inline-flex items-center self-start px-3 py-1.5 gap-1.5 text-sm font-semibold text-tinta bg-superficie border border-linha-forte rounded-md transition-colors hover:bg-sutil-forte"
    >
      <IconeSetaEsquerda className="size-4" />
      Voltar
    </Link>
  );
}
