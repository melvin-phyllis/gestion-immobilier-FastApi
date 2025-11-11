import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Inscription | ImmoSphere",
  description: "Creez votre espace client ImmoSphere.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
