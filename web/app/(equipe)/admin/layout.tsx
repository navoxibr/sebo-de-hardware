import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Painel da equipe", template: "%s | Painel da equipe" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
