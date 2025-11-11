import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Connexion | ImmoSphere",
  description: "Accedez a votre tableau de bord ImmoSphere.",
};

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>{children}</>
  );
}
