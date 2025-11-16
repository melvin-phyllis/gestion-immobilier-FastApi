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
  { label: "Fonctionnalités", href: "#fonctionnalites" },
  { label: "Expérience", href: "#avantages" },
  { label: "Tarifs", href: "#tarifs" },
];

const heroStats = [
  { value: "1 200+", label: "lots pilotés" },
  { value: "98%", label: "loyers encaissés à temps" },
  { value: "3h", label: "gagnées / dossier" },
];

const partners = ["BNP Re", "Foncia", "IAD", "Colonies", "Keymex", "La Résidence"];

const featureGrid = [
  {
    title: "Cash-flow automatique",
    description: "Encaissements, relances EmailJS et justificatifs envoyés sans quitter le tableau de bord.",
    icon: LuCoins,
    chips: ["Stripe", "EmailJS", "SEPA"],
  },
  {
    title: "Command center",
    description: "Vue 360° sur locataires, baux, documents et tâches partagées avec vos équipes.",
    icon: LuLayers,
    chips: ["Vue Kanban", "Notes privées"],
  },
  {
    title: "Alerte intelligente",
    description: "Retards, validations ou visites : chaque étape déclenche une notif contextualisée.",
    icon: LuBell,
    chips: ["Mail", "Push", "Webhook"],
  },
  {
    title: "Signature qualifiée",
    description: "Contrats prêts à l'emploi, horodatage et archivage AES pour tous vos baux.",
    icon: LuShieldCheck,
    chips: ["RGPD", "eIDAS"],
  },
  {
    title: "Calendrier partagé",
    description: "Visites, états des lieux et interventions prestataires synchronisés sur toutes vos équipes.",
    icon: LuCalendarCheck,
    chips: ["Google", "Outlook"],
  },
  {
    title: "Insights exploitables",
    description: "KPIs temps réel, prévisions de vacance et alertes de rentabilité par bien.",
    icon: LuChartBar,
    chips: ["Rapports PDF", "Exports"],
  },
];

const automationSteps = [
  { title: "Import & nettoyage", detail: "CSV, Excel ou Firebase : un clic pour harmoniser vos données." },
  { title: "Scénarios de loyers", detail: "Définissez vos cycles, seuils de pénalité et relances multi-canaux." },
  { title: "Exécution automatique", detail: "Cron quotidien + assistant IA pour suivre les exceptions uniquement." },
];

const proofPoints = [
  {
    title: "Expérience locataire apaisée",
    description: "Portail 24/7, paiement sécurisé et suivi des demandes pour réduire les appels entrants.",
    bullets: ["Chat contextualisé", "Historique partagé", "Notifications temps réel"],
  },
  {
    title: "Conformité intégrée",
    description: "RGPD, audit trail, archivage légal et contrôles d'identité intégrés par défaut.",
    bullets: ["Piste d'audit exportable", "Horodatage qualifié", "Chiffrement AES-256"],
  },
];

const testimonials = [
  {
    quote:
      "ImmoSphere remplace quatre outils et nous fait gagner deux cycles de facturation chaque trimestre.",
    author: "Claire Bernard",
    role: "COO, Colonies",
  },
  {
    quote: "Le module de relance automatique a divisé nos impayés par deux en moins de six mois.",
    author: "Yanis Ferret",
    role: "Head of Asset Management, IAD",
  },
];

const faqs = [
  {
    question: "Combien de temps pour être opérationnel ?",
    answer: "48h suffisent : nous importons vos lots, configurons Stripe/EmailJS et formons vos équipes.",
  },
  {
    question: "Comment fonctionne la tarification ?",
    answer: "Un abonnement mensuel par lot actif avec remises dégressives dès 50 lots.",
  },
  {
    question: "Puis-je garder mes outils existants ?",
    answer: "Oui, API publiques + webhooks permettent de synchroniser compta, CRM et BI.",
  },
];

export default function Page() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950" />
      <div className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(79,70,229,0.35),_transparent_55%)]" />
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-8">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-brand-400">ImmoSphere 360</p>
            <p className="text-sm text-slate-400">Gestion locative augmentée</p>
          </div>
          <nav className="hidden items-center gap-6 text-sm text-slate-300 md:flex">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} className="transition hover:text-white">
                {link.label}
              </a>
            ))}
          </nav>
          <Link href="/login" className="btn btn-primary rounded-full px-6 text-sm font-semibold">
            Espace client
          </Link>
        </header>

        <section className="mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-10 md:grid-cols-[1.1fr,0.9fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-1 text-xs uppercase tracking-[0.3em] text-slate-300">
              <LuSparkles className="h-4 w-4" /> Suite premium pour bailleurs exigeants
            </span>
            <h1 className="mt-6 text-4xl font-semibold leading-tight text-white sm:text-5xl">
              Centralisez vos loyers, automatisez vos relances et soignez chaque locataire.
            </h1>
            <p className="mt-6 text-lg text-slate-300">
              ImmoSphere orchestre vos encaissements Stripe, vos relances EmailJS et vos équipes terrain dans une interface
              claire, conforme et prête pour la croissance.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/login" className="btn btn-primary rounded-full px-8 text-sm font-semibold">
                Lancer la démo guidée
              </Link>
              <button className="btn btn-ghost rounded-full border border-white/20 px-6 text-sm text-white">
                Télécharger la plaquette
              </button>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {heroStats.map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-2xl font-semibold text-white">{stat.value}</p>
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.4em] text-slate-400">
              <p>Flux mensuels</p>
              <span className="rounded-full border border-emerald-400/40 px-3 py-1 text-emerald-400">Temps réel</span>
            </div>
            <div className="mt-6 space-y-5 text-sm">
              {[
                { label: "Loyers encaissés", value: "68 500 €", delta: "+12%" },
                { label: "Charges provisionnées", value: "18 200 €", delta: "+4%" },
                { label: "Dossiers urgents", value: "3 priorités", delta: "Focus" },
              ].map((item) => (
                <article key={item.label} className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
                  <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.3em] text-slate-400">
                    <p>{item.label}</p>
                    <span className="font-semibold text-emerald-400">{item.delta}</span>
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-white">{item.value}</p>
                </article>
              ))}
            </div>
            <div className="mt-8 rounded-2xl border border-brand-500/40 bg-brand-500/10 p-5">
              <h3 className="text-lg font-semibold text-white">Assistant prédictif</h3>
              <p className="mt-2 text-sm text-slate-300">
                Détecte les lots sous-performants, simule vos scénarios fiscaux et suggère les prochaines actions.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-6 px-4 pb-16 text-sm text-slate-400">
          <p className="text-xs uppercase tracking-[0.4em] text-slate-500">Ils nous font confiance</p>
          <div className="flex flex-wrap items-center justify-center gap-4 opacity-80">
            {partners.map((partner) => (
              <span key={partner} className="text-sm tracking-[0.2em] text-slate-500">
                {partner}
              </span>
            ))}
          </div>
        </section>

        <section
          id="fonctionnalites"
          className="mx-auto max-w-6xl space-y-8 rounded-[2.5rem] border border-white/10 bg-white/5 px-6 py-12 backdrop-blur md:px-10"
        >
          <div className="text-center">
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">Fonctionnalités clés</p>
            <h2 className="mt-3 text-3xl font-semibold text-white">Tout piloter sans quitter votre navigateur.</h2>
            <p className="mt-3 text-slate-300">
              ImmoSphere combine portail bailleur, CRM, recouvrement et reporting premium au sein d&apos;une seule expérience.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featureGrid.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title} className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-xl">
                  <div className="flex items-center gap-3">
                    <span className="rounded-2xl bg-white/10 p-3 text-brand-400">
                      <Icon className="h-6 w-6" />
                    </span>
                    <h3 className="text-lg font-semibold text-white">{feature.title}</h3>
                  </div>
                  <p className="mt-3 text-sm text-slate-300">{feature.description}</p>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-400">
                    {feature.chips.map((chip) => (
                      <span key={chip} className="rounded-full border border-white/20 px-3 py-1 uppercase tracking-[0.3em]">
                        {chip}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section
          id="avantages"
          className="mx-auto mt-16 max-w-6xl grid gap-10 rounded-[2.5rem] border border-white/10 bg-gradient-to-br from-slate-900 to-slate-950 px-6 py-12 md:grid-cols-[1.1fr,0.9fr] md:px-10"
        >
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-500">Expérience ImmoSphere</p>
            <h3 className="mt-3 text-3xl font-semibold text-white">Des workflows pensés pour les équipes sur le terrain.</h3>
            <p className="mt-3 text-slate-300">
              Gestion des demandes, tâches multi-sites, suivi fournisseurs et reporting pilotés par IA pour consacrer votre temps à la relation.
            </p>
            <div className="mt-8 space-y-6">
              {proofPoints.map((point) => (
                <article key={point.title} className="rounded-3xl border border-white/10 bg-slate-900/60 p-6">
                  <h4 className="text-xl font-semibold text-white">{point.title}</h4>
                  <p className="mt-2 text-sm text-slate-300">{point.description}</p>
                  <ul className="mt-4 space-y-2 text-sm text-slate-400">
                    {point.bullets.map((bullet) => (
                      <li key={bullet}>• {bullet}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <p className="text-xs uppercase tracking-[0.4em] text-slate-500">Automatisation</p>
            <h3 className="mt-3 text-2xl font-semibold text-white">Un plan clair en trois étapes.</h3>
            <div className="mt-6 space-y-6">
              {automationSteps.map((step, index) => (
                <article key={step.title} className="flex gap-4">
                  <span className="mt-1 flex h-8 w-8 items-center justify-center rounded-full border border-white/30 text-sm font-semibold text-white">
                    {index + 1}
                  </span>
                  <div>
                    <h4 className="text-lg font-semibold text-white">{step.title}</h4>
                    <p className="text-sm text-slate-300">{step.detail}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto mt-16 max-w-6xl grid gap-6 px-4 md:grid-cols-2">
          {testimonials.map((testimonial) => (
            <article key={testimonial.author} className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
              <p className="text-lg font-semibold text-white">“{testimonial.quote}”</p>
              <p className="mt-4 text-sm text-slate-400">
                {testimonial.author} — {testimonial.role}
              </p>
            </article>
          ))}
        </section>

        <section className="mx-auto mt-16 max-w-5xl rounded-[2.5rem] border border-white/10 bg-white/5 px-6 py-12 text-slate-200 backdrop-blur md:px-10">
          <h3 className="text-center text-3xl font-semibold text-white">Questions fréquentes</h3>
          <div className="mt-8 space-y-6">
            {faqs.map((faq) => (
              <details key={faq.question} className="group rounded-2xl border border-white/10 bg-slate-950/60 p-6">
                <summary className="cursor-pointer text-lg font-semibold text-white group-open:text-brand-300">
                  {faq.question}
                </summary>
                <p className="mt-3 text-sm text-slate-300">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section
          id="tarifs"
          className="mx-auto my-16 max-w-5xl rounded-[2.5rem] border border-white/10 bg-gradient-to-r from-brand-500/30 via-slate-900 to-indigo-500/40 px-6 py-12 text-center text-white"
        >
          <p className="text-xs uppercase tracking-[0.4em] text-white/70">Passer à ImmoSphere</p>
          <h3 className="mt-4 text-3xl font-semibold">Prêt à accélérer votre portefeuille locatif ?</h3>
          <p className="mt-3 text-slate-100/80">
            Onboardez-vous en 48h : paramétrage, import des lots, formation et support premium inclus.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link href="/login" className="btn btn-primary rounded-full px-8 text-sm font-semibold">
              Accéder à la démo
            </Link>
            <button className="btn btn-ghost rounded-full border border-white/40 px-6 text-sm text-white">
              Parler à un expert
            </button>
          </div>
        </section>

        <footer className="mx-auto mb-10 flex w-full max-w-6xl flex-col gap-4 rounded-3xl border border-white/10 bg-slate-950/70 px-6 py-6 text-xs uppercase tracking-[0.3em] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} ImmoSphere — Gestion locative nouvelle génération.</p>
          <div className="flex flex-wrap items-center gap-6 text-[0.7rem]">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} className="transition hover:text-white">
                {link.label}
              </a>
            ))}
            <Link href="/login" className="transition hover:text-white">
              Connexion
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
