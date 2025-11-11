import Link from "next/link";
import { LuArrowUpRight, LuCreditCard, LuFileStack, LuMessageSquare, LuUserPlus } from "react-icons/lu";

const quickActions = [
  {
    title: "Ajouter des locataires",
    description: "Creer un dossier complet en 3 minutes avec pieces jointes et controles auto.",
    icon: LuUserPlus,
    cta: "Nouveau locataire",
    href: "/dashbord/locataires",
  },
  {
    title: "Configurer un moyen de paiement",
    description: "Mandat SEPA, virement planifie ou paiement carte recurrent.",
    icon: LuCreditCard,
    cta: "Ajouter un IBAN",
    href: "/dashbord/paiements",
  },
  {
    title: "Envoyer un message personnalise",
    description: "Selectionnez vos locataires et envoyez une note ciblee.",
    icon: LuMessageSquare,
    cta: "Rediger",
    href: "/dashbord/messages",
  },
  {
    title: "Importer des documents",
    description: "Baux, etats des lieux, attestations : tout est centralise.",
    icon: LuFileStack,
    cta: "Glisser-deposer",
    href: "/dashbord/proprietes",
  },
];

export default function DashboardActions() {
  return (
    <section className="rounded-[2.5rem] border border-sky-100 bg-white/90 p-10 shadow-xl shadow-sky-100/80">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Actions rapides</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">Tout piloter en quelques clics.</h1>
          <p className="mt-2 text-sm text-slate-500">
            Choisissez une action pour ouvrir l assistant dedie et suivre les memes lignes graphiques que la page de connexion.
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <article
              key={action.title}
              className="group rounded-3xl border border-sky-100 bg-sky-50 p-6 text-sm shadow-lg shadow-white transition hover:-translate-y-1 hover:border-sky-300"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-5 text-xl font-semibold text-slate-900">{action.title}</h2>
              <p className="mt-2 text-slate-600">{action.description}</p>
              <Link
                href={action.href}
                className="btn btn-link mt-5 inline-flex items-center gap-2 px-0 text-xs font-semibold uppercase tracking-[0.35em] text-sky-600 transition group-hover:text-sky-800"
              >
                {action.cta}
                <LuArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
