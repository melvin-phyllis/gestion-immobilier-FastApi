'use client';

import { getAuth, onAuthStateChanged, signOut } from "firebase/auth";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  LuBell,
  LuCreditCard,
  LuHouse,
  LuKey,
  LuLayoutDashboard,
  LuMail,
  LuSearch,
  LuUsers,
  LuZap,
} from "react-icons/lu";
import { toast } from "react-toastify";
import { firebaseApp } from "../../firebase/config";
import { authStorage, logoutFirebase, persistFirebaseSession, type AuthUser } from "../../lib/auth-client";

const navItems = [
  { label: "Vue generale", href: "/dashbord", icon: LuLayoutDashboard },
  { label: "Actions rapides", href: "/dashbord/actions", icon: LuZap },
  { label: "Paiements", href: "/dashbord/paiements", icon: LuCreditCard },
  { label: "Messages", href: "/dashbord/loyers", icon: LuMail },
  { label: "Locations", href: "/dashbord/locations", icon: LuKey },
  { label: "Locataires", href: "/dashbord/locataires", icon: LuUsers },
  { label: "Proprietes", href: "/dashbord/proprietes", icon: LuHouse },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const auth = getAuth(firebaseApp);
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        authStorage.clearSession();
        router.replace("/login");
        return;
      }
      if (!user.emailVerified) {
        toast.info("Veuillez verifier votre email pour acceder au tableau de bord.");
        await signOut(auth);
        authStorage.clearSession();
        router.replace("/login");
        return;
      }
      const session = await persistFirebaseSession(user);
      setCurrentUser(session.user);
      setIsReady(true);
    });
    return () => unsubscribe();
  }, [router]);

  const initials = useMemo(() => {
    if (!currentUser?.name) return "LO";
    const [first = "", second = ""] = currentUser.name.split(" ");
    return `${first[0] ?? ""}${second[0] ?? ""}`.toUpperCase() || "LO";
  }, [currentUser]);

  const handleLogout = async () => {
    await logoutFirebase();
    toast.info("Deconnexion reussie.");
    router.replace("/login");
  };

  const handleSearchNavigate = () => {
    const raw = searchTerm.trim();
    const q = raw.toLowerCase();
    if (!q) return;
    const query = `?q=${encodeURIComponent(raw)}`;
    if (q.includes("locataire") || q.includes("loca")) {
      router.push(`/dashbord/locataires${query}`);
    } else if (q.includes("propr") || q.includes("bien") || q.includes("lot")) {
      router.push(`/dashbord/proprietes${query}`);
    } else if (q.includes("paiement") || q.includes("stripe") || q.includes("facture")) {
      router.push(`/dashbord/paiements${query}`);
    } else if (q.includes("location") || q.includes("bail")) {
      router.push(`/dashbord/locations${query}`);
    } else {
      router.push(`/dashbord/locataires${query}`);
    }
    setSearchTerm("");
  };

  if (!isReady) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-sky-50 via-white to-sky-100 text-slate-900">
        <div className="rounded-3xl border border-sky-100 bg-white/80 px-6 py-4 text-sm text-slate-500 shadow-lg">
          Verification de la session...
        </div>
      </main>
    );
  }
  const activeNav =
    navItems.find((item) =>
      item.href === "/dashbord" ? pathname === item.href : pathname?.startsWith(item.href),
    ) ?? navItems[0];

  return (
    <main className="flex min-h-screen flex-col bg-gradient-to-br from-sky-50 via-white to-sky-100 text-slate-900">
      <div className="flex flex-1">
        <aside className="hidden w-64 flex-col border-r border-sky-100 bg-white/90 px-4 py-6 shadow-xl shadow-sky-100/70 xl:flex">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-2xl border border-sky-100 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm"
          >
            <span className="rounded-xl bg-sky-500/90 px-2 py-1 text-xs uppercase tracking-[0.35em] text-white">LO</span>
            Locatus
          </Link>

          <div className="mt-8 space-y-1 text-sm text-slate-500">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === "/dashbord" ? pathname === item.href : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-2xl border px-3 py-2 transition ${isActive
                      ? "border-sky-300 bg-sky-50 text-sky-700 shadow-sm shadow-sky-100"
                      : "border-transparent text-slate-500 hover:border-sky-100 hover:bg-sky-50 hover:text-slate-900"
                    }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </aside>

        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-sky-100 bg-white/95 px-4 py-4 shadow-sm backdrop-blur">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-4">
              <div>
                <p className="text-[0.6rem] uppercase tracking-[0.45em] text-slate-400">Espace proprietaire</p>
                <h1 className="text-xl font-semibold text-slate-900">{activeNav.label}</h1>
              </div>
              <div className="flex flex-1 items-center gap-3">
                <div className="relative flex-1">
                  <LuSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    type="search"
                    placeholder="Rechercher un lot, locataire, paiement..."
                    className="w-full rounded-2xl border border-sky-100 bg-sky-50 py-2 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleSearchNavigate();
                      }
                    }}
                  />
                </div>
                <button className="rounded-2xl border border-sky-100 bg-sky-50 p-2 text-slate-500 transition hover:bg-white">
                  <LuBell className="h-5 w-5" aria-hidden="true" />
                </button>
                <div className="flex items-center gap-2">
                  <div className="rounded-full border border-sky-100 bg-slate-900 px-3 py-2 text-xs font-semibold uppercase tracking-[0.35em] text-white">
                    {initials}
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-400 transition hover:text-rose-500"
                  >
                    Quitter
                  </button>
                </div>
              </div>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto px-3 py-6 sm:px-4 sm:py-8">
            <div className="mx-auto w-full max-w-6xl space-y-6 text-slate-900">{children}</div>
          </div>
        </div>
      </div>

      <nav className="sticky bottom-0 z-40 border-t border-sky-100 bg-white/95 px-3 py-2 shadow-lg shadow-sky-100/80 xl:hidden">
        <ul className="flex items-stretch gap-2 overflow-x-auto text-[0.55rem] font-semibold uppercase tracking-[0.25em] text-slate-400">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === "/dashbord" ? pathname === item.href : pathname?.startsWith(item.href);
            return (
              <li key={item.href} className="min-w-[72px]">
                <Link
                  href={item.href}
                  className={`flex flex-col items-center rounded-2xl border px-2 py-2 text-2sm ${
                    isActive ? "border-sky-300 bg-sky-50 text-sky-700" : "border-transparent text-slate-400"
                  }`}
                >
                  <Icon className="mb-1 h-4 w-4 text-[7px]" />
                  <span className="text-[7px]">{item.label.split(" ")[0]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </main>
  );
}
