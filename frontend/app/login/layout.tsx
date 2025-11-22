import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Connexion | Locatus",
  description: "Accedez a votre tableau de bord Locatus.",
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
