import type { Metadata } from "next";
import type { ReactNode } from "react";

// Só dá o nome da aba e da prévia do link a todas as páginas do painel: "Painel Admin — SPT".
export const metadata: Metadata = { title: "Painel Admin" };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
