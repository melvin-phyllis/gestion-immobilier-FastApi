import Link from "next/link";
import {
  LuBell,
  LuCalendarCheck,
  LuChartBar,
  LuCoins,
  LuLayers,
  LuShieldCheck,
  LuSparkles,
} from "react-icons/lu";

const navLinks = [
  { label: "Fonctionnalites", href: "#fonctionnalites" },
  { label: "Avantages", href: "#avantages" },
  { label: "Tarification", href: "#tarifs" },
];

const features = [
  {
    title: "Automatisation des loyers",
    description:
      "Encaissements intelligents, relances automatiques et reconciliation bancaire sans effort.",
    icon: LuCoins,
  },
  {
    title: "Pilotage centralise",
    description: "Vue 360 sur vos biens, locataires et echeances dans un seul tableau de bord.",
    icon: LuLayers,
  },
  {
    title: "Alertes en temps reel",
    description: "Notifications ciblees pour chaque action critique : retard, validation, signature.",
    icon: LuBell,
  },
  {
    title: "Signature digitale",
    description: "Contrats prets a l&apos;emploi, signature qualifiee et archivage juridique securise.",
    icon: LuShieldCheck,
  },
  {
    title: "Planification proactive",
    description: "Calendrier partage pour visites, etats des lieux et interventions prestataires.",
    icon: LuCalendarCheck,
  },
  {
    title: "Analyses intelligentes",
    description: "KPIs personnalisables, projections de cash-flow et alertes de vacance.",
    icon: LuChartBar,
  },
];

const metrics = [
  { value: "98%", label: "Taux de loyers encaisses a temps" },
  { value: "3h", label: "Temps gagne par dossier / semaine" },
  { value: "-42%", label: "Reduction des impayes constates" },
  { value: "24/7", label: "Portail proprietaire & locataire" },
];

export default function Page() {
  return (
    <main
      className="relative min-h-screen bg-cover bg-center bg-fixed px-4 py-12 text-base-100"
      style={{ backgroundImage: "url(\"/dashboard-bg.jpg\")" }}
    >
      <div className="absolute inset-0 bg-slate-950/80" aria-hidden="true" />
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-12 text-base-100">
        <header className="sticky top-4 z-30 rounded-3xl border border-white/15 bg-slate-950/70 px-6 py-4 shadow-2xl shadow-black/40 backdrop-blur">
          <div className="flex flex-wrap items-center gap-4 text-sm text-base-100/70">
            <div>
              <span className="badge badge-outline border-brand-600/60 text-[0.55rem] font-semibold uppercase tracking-[0.4em] text-brand-600">
                ImmoSphere
              </span>
              <p className="mt-2 text-xs uppercase tracking-[0.3em] text-base-100/60">Gestion locative</p>
            </div>
            <nav className="flex flex-1 flex-wrap items-center justify-center gap-4 text-[0.65rem] uppercase tracking-[0.3em] text-base-100/60">
              {navLinks.map((link) => (
                <a key={link.href} href={link.href} className="transition hover:text-base-100">
                  {link.label}
                </a>
              ))}
            </nav>
            <Link
              href="/login"
              className="btn btn-sm rounded-2xl border border-white/20 bg-white/10 text-xs font-semibold text-white shadow-lg shadow-brand-600/40 hover:bg-white/20"
            >
              Espace client
            </Link>
          </div>
        </header>

        <section className="grid gap-10 lg:grid-cols-[1.05fr,0.95fr]">
          <div className="rounded-[2.5rem] border border-white/15 bg-slate-950/70 p-10 shadow-2xl shadow-black/50 backdrop-blur">
            <span className="badge badge-outline border-brand-600/60 text-[0.55rem] font-semibold uppercase tracking-[0.4em] text-brand-600">
              Portail proprietaires
            </span>
            <h1 className="mt-6 text-4xl font-semibold leading-tight text-base-100 sm:text-5xl">
              Orchestrez chaque etape de votre gestion locative depuis une interface unique.
            </h1>
            <p className="mt-6 text-base text-base-100/70">
              ImmoSphere combine automatisation, conformite et experience premium pour des bailleurs exigeants.
              Retrouvez vos flux financiers, vos locataires et vos equipes dans un environnement sobre et securise.
            </p>

            <div className="mt-8 flex flex-wrap gap-4 text-sm">
              <button className="btn btn-primary rounded-2xl px-6 text-sm font-semibold shadow-2xl shadow-brand-600/40">
                Decouvrir la plateforme
              </button>
              <button className="btn btn-ghost border border-white/30 bg-transparent text-base-100 hover:border-white/50 hover:bg-white/10">
                Planifier une demo
              </button>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-3">
              {[
                { value: "1200+", label: "Lots suivis au quotidien" },
                { value: "56", label: "Villes couvertes" },
                { value: "4.8/5", label: "Satisfaction bailleurs" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 shadow-inner shadow-black/40"
                >
                  <p className="text-2xl font-semibold text-base-100">{stat.value}</p>
                  <p className="text-[0.6rem] uppercase tracking-[0.35em] text-base-100/60">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2.5rem] border border-white/15 bg-slate-950/70 p-6 shadow-2xl shadow-black/50 backdrop-blur">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[0.6rem] uppercase tracking-[0.35em] text-base-100/60">Tableau de bord live</p>
                <p className="mt-2 text-2xl font-semibold text-base-100">Flux mensuels</p>
              </div>
              <span className="badge badge-outline border-brand-600/50 bg-brand-600/10 text-[0.55rem] font-semibold uppercase tracking-[0.35em] text-brand-600">
                Temps reel
              </span>
            </div>
            <div className="mt-8 space-y-4 text-sm">
              {[
                { label: "Loyers encaisses", value: "68 500 EUR", delta: "+12%" },
                { label: "Charges provisionnees", value: "18 200 EUR", delta: "+4%" },
                { label: "Dossiers en validation", value: "9 locataires", delta: "2 urgents" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-white/15 bg-slate-900/70 p-4 shadow-inner shadow-black/30"
                >
                  <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.35em] text-base-100/60">
                    <p>{item.label}</p>
                    <span className="font-semibold text-emerald-500">{item.delta}</span>
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-base-100">{item.value}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 rounded-2xl border border-brand-600/40 bg-brand-600/15 p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-brand-600/15 p-3 text-brand-600">
                  <LuSparkles className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm text-base-100/70">Assistant predictif</p>
              <p className="text-lg font-semibold text-base-100">Plan d&apos;optimisation pret</p>
                </div>
              </div>
              <p className="mt-3 text-sm text-base-100/70">
                Detecte les lots sous-performants, simule vos scenarios fiscaux et partage des actions concretes.
              </p>
            </div>
          </div>
        </section>

        <section
          id="fonctionnalites"
          className="rounded-[2.5rem] border border-white/15 bg-slate-950/70 p-10 shadow-2xl shadow-black/50 backdrop-blur"
        >
          <div className="text-center">
            <p className="text-xs uppercase tracking-[0.4em] text-base-100/60">Fonctionnalites cles</p>
            <h2 className="mt-3 text-3xl font-semibold text-base-100">Vos workflows retrouvent la meme elegance.</h2>
            <p className="mt-3 text-base-100/70">
              Chaque module reprend les codes visuels de votre espace de connexion : badges fins, angles doux et effet verre.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="rounded-3xl border border-white/12 bg-slate-900/70 p-6 text-sm shadow-lg shadow-black/40 transition hover:-translate-y-1 hover:border-brand-600/50"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600/10 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-base-100">{feature.title}</h3>
                  <p className="mt-2 text-base-100/70">{feature.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section id="avantages" className="grid gap-10 lg:grid-cols-2">
          <div className="rounded-[2.5rem] border border-white/15 bg-slate-950/70 p-10 shadow-2xl shadow-black/50 backdrop-blur">
            <span className="badge badge-outline border-brand-600/60 text-[0.6rem] font-semibold uppercase tracking-[0.4em] text-brand-600">
              Resultats mesurables
            </span>
            <h3 className="mt-5 text-3xl font-semibold text-base-100">Des gains visibles en moins d&apos;un trimestre.</h3>
            <p className="mt-4 text-base-100/70">
              Nos automatisations reduisent les taches repetitives tout en renforcant la relation avec vos locataires.
            </p>

            <div className="mt-10 grid grid-cols-2 gap-6 text-center">
              {metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-3xl border border-white/12 bg-slate-900/70 p-5 shadow-inner shadow-black/30"
                >
                  <p className="text-3xl font-semibold text-base-100">{metric.value}</p>
                  <p className="mt-2 text-[0.6rem] uppercase tracking-[0.35em] text-base-100/60">{metric.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <article className="rounded-3xl border border-white/12 bg-slate-950/70 p-8 shadow-2xl shadow-black/40 backdrop-blur">
              <h4 className="text-xl font-semibold text-base-100">Experience locataire apaisee</h4>
              <p className="mt-3 text-base-100/70">
                Portail 24/7, paiement securise, suivi des demandes et historique transparent pour reduire les appels.
              </p>
              <ul className="mt-5 space-y-2 text-sm text-base-100/70">
                <li>- Chat contextualise avec votre equipe</li>
                <li>- Acces instantane aux pieces justificatives</li>
                <li>- Notifications push et e-mail synchronisees</li>
              </ul>
            </article>
            <article className="rounded-3xl border border-white/12 bg-slate-950/70 p-8 shadow-2xl shadow-black/40 backdrop-blur">
              <h4 className="text-xl font-semibold text-base-100">Conformite integree</h4>
              <p className="mt-3 text-base-100/70">
          Controles automatiques RGPD, archivage legal et pistes d&apos;audit exportables en un clic.
              </p>
              <div className="mt-5 flex flex-wrap gap-3 text-xs uppercase tracking-[0.35em] text-base-100/60">
                <span className="badge border-white/15 bg-transparent px-4 py-3 text-[0.55rem] text-base-100">RGPD READY</span>
                <span className="badge border-white/15 bg-transparent px-4 py-3 text-[0.55rem] text-base-100">ISO 27001</span>
                <span className="badge border-white/15 bg-transparent px-4 py-3 text-[0.55rem] text-base-100">EIDAS</span>
              </div>
            </article>
          </div>
        </section>

        <section
          id="tarifs"
          className="rounded-[2.5rem] border border-white/15 bg-gradient-to-r from-brand-600/30 via-slate-950/70 to-indigo-500/30 p-10 text-center shadow-2xl shadow-black/50 backdrop-blur"
        >
          <p className="text-xs uppercase tracking-[0.4em] text-base-100/60">Call-to-action</p>
          <h3 className="mt-4 text-3xl font-semibold text-base-100">Pret a accelerer votre portefeuille locatif ?</h3>
          <p className="mt-3 text-base-100/70">
            Onboardez-vous en moins de 48h : parametre, import des lots et formation equipe compris.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/login"
              className="btn btn-primary rounded-2xl px-8 text-sm font-semibold shadow-2xl shadow-brand-600/40"
            >
              Acceder a la demo guidee
            </Link>
            <button className="btn btn-ghost border border-white/30 bg-transparent text-base-100 hover:border-white/60 hover:bg-white/10">
              Telecharger la plaquette
            </button>
          </div>
        </section>

        <footer className="rounded-3xl border border-white/15 bg-slate-950/70 px-8 py-6 text-xs uppercase tracking-[0.3em] text-base-100/60">
          <div className="flex flex-col gap-3 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
            <p>Copyright {new Date().getFullYear()} ImmoSphere - Gestion locative nouvelle generation.</p>
            <div className="flex flex-wrap items-center justify-center gap-5 sm:justify-end">
              <a href="#fonctionnalites" className="transition hover:text-base-100">
                Fonctionnalites
              </a>
              <a href="#avantages" className="transition hover:text-base-100">
                Avantages
              </a>
              <Link href="/login" className="transition hover:text-base-100">
                Connexion
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}
