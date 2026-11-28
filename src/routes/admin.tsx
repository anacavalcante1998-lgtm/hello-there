import { createFileRoute, Outlet } from "@tanstack/react-router";
import { LibraryFrame } from "@/components/library-frame";

export const Route = createFileRoute("/admin")({ component: AdminRoute, head: () => ({ meta: [
  { title: "Administração — Minha Biblioteca" },
  { name: "description", content: "Painel de administração da Minha Biblioteca." },
  { property: "og:title", content: "Administração — Minha Biblioteca" },
  { property: "og:description", content: "Gerencie sua biblioteca digital." },
  { property: "og:type", content: "website" },
  { name: "twitter:card", content: "summary" },
] }) });

function AdminRoute() {
  return <><LibraryFrame initialHash="#/admin" /><Outlet /></>;
}
