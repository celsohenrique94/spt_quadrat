import type { ReactNode } from "react";

interface PropriedadesIcone {
  className?: string;
}

function IconeBase({
  className = "size-4",
  children,
}: PropriedadesIcone & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

export function IconeManualCampo({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10Z" />
      <circle cx="12" cy="11" r="2.2" />
    </IconeBase>
  );
}

export function IconeManualDesenho({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
      <path d="m3 12 9 4.5 9-4.5" />
      <path d="m3 16.5 9 4.5 9-4.5" />
    </IconeBase>
  );
}

export function IconePainel({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <rect width="7" height="7" x="3" y="3" rx="1.5" />
      <rect width="7" height="7" x="14" y="3" rx="1.5" />
      <rect width="7" height="7" x="3" y="14" rx="1.5" />
      <rect width="7" height="7" x="14" y="14" rx="1.5" />
    </IconeBase>
  );
}

export function IconeCadastros({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </IconeBase>
  );
}

export function IconeOpcoes({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <path d="M9 6h11" />
      <path d="M9 12h11" />
      <path d="M9 18h11" />
      <circle cx="4.5" cy="6" r="1" />
      <circle cx="4.5" cy="12" r="1" />
      <circle cx="4.5" cy="18" r="1" />
    </IconeBase>
  );
}

export function IconeMenu({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
    </IconeBase>
  );
}

export function IconeFechar({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </IconeBase>
  );
}

export function IconeBusca({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </IconeBase>
  );
}

export function IconeSetaDireita({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <path d="m9 6 6 6-6 6" />
    </IconeBase>
  );
}

export function IconeSetaEsquerda({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <path d="m15 6-6 6 6 6" />
    </IconeBase>
  );
}

export function IconeFoto({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    </IconeBase>
  );
}

export function IconeVideo({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <polygon points="7 4 19 12 7 20 7 4" />
    </IconeBase>
  );
}

export function IconeSimbolo({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <rect width="14" height="14" x="5" y="5" rx="2" />
      <path d="M5 12h14M12 5v14" />
    </IconeBase>
  );
}

export function IconeLua({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z" />
    </IconeBase>
  );
}

export function IconeSol({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </IconeBase>
  );
}

export function IconeInformacao({ className }: PropriedadesIcone) {
  return (
    <IconeBase className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </IconeBase>
  );
}
