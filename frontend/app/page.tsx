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
    <main className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-slate-50 text-slate-900">
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-sky-100 via-white to-blue-50" />
      <div className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(14,116,210,0.2),_transparent_60%)]" />
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between rounded-full border border-sky-100 bg-white/90 px-4 py-5 shadow-xl shadow-sky-100/60">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-sky-600">ImmoSphere 360</p>
            <p className="text-sm text-slate-500">Gestion locative augmentée</p>
          </div>
          <nav className="hidden items-center gap-6 text-sm text-slate-600 md:flex">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} className="transition hover:text-sky-700">
                {link.label}
              </a>
            ))}
          </nav>
          <Link href="/login" className="btn btn-primary rounded-full px-6 text-sm font-semibold text-white shadow-lg shadow-sky-200">
            Espace client
          </Link>
        </header>

        <section className="mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-14 md:grid-cols-[1.1fr,0.9fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-4 py-1 text-xs uppercase tracking-[0.3em] text-slate-600 shadow-sm">
              <LuSparkles className="h-4 w-4" /> Suite premium pour bailleurs exigeants
            </span>
            <h1 className="mt-6 text-4xl font-semibold leading-tight text-slate-900 sm:text-5xl">
              Centralisez vos loyers, automatisez vos relances et soignez chaque locataire.
            </h1>
            <p className="mt-6 text-lg text-slate-600">
              ImmoSphere orchestre vos encaissements Stripe, vos relances EmailJS et vos équipes terrain dans une interface
              claire, conforme et prête pour la croissance.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/login" className="btn btn-primary rounded-full px-8 text-sm font-semibold text-white shadow-lg shadow-sky-200">
                Lancer la démo guidée
              </Link>
              <button className="btn btn-outline rounded-full border border-sky-200 px-6 text-sm text-slate-700 hover:border-sky-400 hover:text-sky-700">
                Télécharger la plaquette
              </button>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {heroStats.map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-sky-100 bg-white p-4 shadow-lg shadow-sky-100/70">
                  <p className="text-2xl font-semibold text-slate-900">{stat.value}</p>
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-500">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-sky-100 bg-white p-6 shadow-2xl shadow-sky-100/80">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.4em] text-slate-500">
              <p>Flux mensuels</p>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-600">Temps réel</span>
            </div>
            <div className="mt-6 space-y-5 text-sm">
              {[
                { label: "Loyers encaissés", value: "68 500 €", delta: "+12%" },
                { label: "Charges provisionnées", value: "18 200 €", delta: "+4%" },
                { label: "Dossiers urgents", value: "3 priorités", delta: "Focus" },
              ].map((item) => (
                <article key={item.label} className="rounded-2xl border border-sky-100 bg-slate-50 p-4">
                  <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.3em] text-slate-500">
                    <p>{item.label}</p>
                    <span className="font-semibold text-emerald-500">{item.delta}</span>
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{item.value}</p>
                </article>
              ))}
            </div>
            <div className="mt-8 rounded-2xl border border-brand-500/30 bg-brand-500/5 p-5">
              <h3 className="text-lg font-semibold text-slate-900">Assistant prédictif</h3>
              <p className="mt-2 text-sm text-slate-600">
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
          className="mx-auto max-w-6xl space-y-8 rounded-[2.5rem] border border-sky-100 bg-white px-6 py-12 shadow-2xl shadow-sky-100/60 md:px-10"
        >
          <div className="text-center">
            <p className="text-xs uppercase tracking-[0.4em] text-slate-500">Fonctionnalités clés</p>
            <h2 className="mt-3 text-3xl font-semibold text-slate-900">Tout piloter sans quitter votre navigateur.</h2>
            <p className="mt-3 text-slate-600">
              ImmoSphere combine portail bailleur, CRM, recouvrement et reporting premium au sein d&apos;une seule expérience.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featureGrid.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title} className="rounded-3xl border border-slate-100 bg-slate-50 p-6 shadow-inner shadow-white">
                  <div className="flex items-center gap-3">
                    <span className="rounded-2xl bg-sky-100 p-3 text-sky-600">
                      <Icon className="h-6 w-6" />
                    </span>
                    <h3 className="text-lg font-semibold text-slate-900">{feature.title}</h3>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">{feature.description}</p>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
                    {feature.chips.map((chip) => (
                      <span key={chip} className="rounded-full border border-slate-200 px-3 py-1 uppercase tracking-[0.3em]">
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
          className="mx-auto mt-16 max-w-6xl grid gap-10 rounded-[2.5rem] border border-sky-100 bg-white px-6 py-12 shadow-2xl shadow-sky-100/60 md:grid-cols-[1.1fr,0.9fr] md:px-10"
        >
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-500">Expérience ImmoSphere</p>
            <h3 className="mt-3 text-3xl font-semibold text-slate-900">Des workflows pensés pour les équipes sur le terrain.</h3>
            <p className="mt-3 text-slate-600">
              Gestion des demandes, tâches multi-sites, suivi fournisseurs et reporting pilotés par IA pour consacrer votre temps à la relation.
            </p>
            <div className="mt-8 space-y-6">
              {proofPoints.map((point) => (
                <article key={point.title} className="rounded-3xl border border-slate-100 bg-slate-50 p-6">
                  <h4 className="text-xl font-semibold text-slate-900">{point.title}</h4>
                  <p className="mt-2 text-sm text-slate-600">{point.description}</p>
                  <ul className="mt-4 space-y-2 text-sm text-slate-500">
                    {point.bullets.map((bullet) => (
                      <li key={bullet}>• {bullet}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-slate-100 bg-slate-50 p-6">
            <p className="text-xs uppercase tracking-[0.4em] text-slate-500">Automatisation</p>
            <h3 className="mt-3 text-2xl font-semibold text-slate-900">Un plan clair en trois étapes.</h3>
            <div className="mt-6 space-y-6">
              {automationSteps.map((step, index) => (
                <article key={step.title} className="flex gap-4">
                  <span className="mt-1 flex h-8 w-8 items-center justify-center rounded-full border border-sky-200 bg-white text-sm font-semibold text-slate-700">
                    {index + 1}
                  </span>
                  <div>
                    <h4 className="text-lg font-semibold text-slate-900">{step.title}</h4>
                    <p className="text-sm text-slate-600">{step.detail}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto mt-16 max-w-6xl grid gap-6 px-4 md:grid-cols-2">
          {testimonials.map((testimonial) => (
            <article key={testimonial.author} className="rounded-3xl border border-slate-100 bg-white p-6 shadow-lg shadow-sky-100/70">
              <p className="text-lg font-semibold text-slate-900">“{testimonial.quote}”</p>
              <p className="mt-4 text-sm text-slate-500">
                {testimonial.author} — {testimonial.role}
              </p>
            </article>
          ))}
        </section>

        <section className="mx-auto mt-16 max-w-5xl rounded-[2.5rem] border border-slate-100 bg-white px-6 py-12 text-slate-700 shadow-2xl shadow-sky-100/50 md:px-10">
          <h3 className="text-center text-3xl font-semibold text-slate-900">Questions fréquentes</h3>
          <div className="mt-8 space-y-6">
            {faqs.map((faq) => (
              <details key={faq.question} className="group rounded-2xl border border-slate-100 bg-slate-50 p-6">
                <summary className="cursor-pointer text-lg font-semibold text-slate-900 group-open:text-sky-600">
                  {faq.question}
                </summary>
                <p className="mt-3 text-sm text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section
          id="tarifs"
          className="mx-auto my-16 max-w-5xl rounded-[2.5rem] border border-sky-100 bg-gradient-to-r from-sky-100 via-white to-blue-100 px-6 py-12 text-center text-slate-900 shadow-2xl shadow-sky-100/60"
        >
          <p className="text-xs uppercase tracking-[0.4em] text-slate-500">Passer à ImmoSphere</p>
          <h3 className="mt-4 text-3xl font-semibold">Prêt à accélérer votre portefeuille locatif ?</h3>
          <p className="mt-3 text-slate-600">
            Onboardez-vous en 48h : paramétrage, import des lots, formation et support premium inclus.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link href="/login" className="btn btn-primary rounded-full px-8 text-sm font-semibold text-white shadow-lg shadow-sky-200">
              Accéder à la démo
            </Link>
            <button className="btn btn-outline rounded-full border border-sky-200 px-6 text-sm text-slate-700 hover:border-sky-400 hover:text-sky-700">
              Parler à un expert
            </button>
          </div>
        </section>

        <footer className="mx-auto mb-10 flex w-full max-w-6xl flex-col gap-4 rounded-3xl border border-sky-100 bg-white px-6 py-6 text-xs uppercase tracking-[0.3em] text-slate-500 shadow-xl shadow-sky-100/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} ImmoSphere — Gestion locative nouvelle génération.</p>
          <div className="flex flex-wrap items-center gap-6 text-[0.7rem]">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} className="transition hover:text-sky-700">
                {link.label}
              </a>
            ))}
            <Link href="/login" className="transition hover:text-sky-700">
              Connexion
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
