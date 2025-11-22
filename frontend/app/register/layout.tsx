import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Inscription | Locatus",
  description: "Creez votre espace client Locatus.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
