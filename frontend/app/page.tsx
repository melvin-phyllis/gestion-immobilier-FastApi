"use client";

import { Button } from '@/code/components/ui/button';
import { Card } from '@/code/components/ui/card';
import { ArrowRight, BarChart3, Building2, Play, Users } from 'lucide-react';
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  LuArrowRight,
  LuBuilding2,
  LuCalendarCheck,
  LuChartBar,
  LuCheck,
  LuClock6,
  LuCreditCard,
  LuFileText,
  LuMailCheck,
  LuMenu,
  LuShield,
  LuStar,
  LuUsers,
  LuX,
} from "react-icons/lu";
const navLinks = [
  { href: "#fonctionnalites", label: "Fonctionnalités" },
  { href: "#modules", label: "Modules" },
  { href: "#tarifs", label: "Tarifs" },
];

const valuePropositions = [
  {
    title: "Gestion locative tout-en-un",
    detail: "Propriétés, locataires, documents et paiements dans un cockpit unique.",
  },
  {
    title: "Automatisation opérationnelle",
    detail: "Stripe Checkout, relances Nodemailer, cron et journaux Firebase.",
  },
  {
    title: "Cas Leader World Perfect",
    detail: "Pensé pour un réseau multi-sites : reporting propriétaire et workflows terrain.",
  },
];

const features = [
  {
    title: "Gestion des Biens",
    description: "Centralisez les informations de vos propriétés",
    icon: Building2,
    color: "text-primary",
    bgColor: "bg-primary/10",
    items: [
      "Fiches détaillées",
      "Suivi des travaux",
      "Historique complet",
      "Galerie photos"
    ]
  },
  {
    title: "Gestion des Locataires",
    description: "Gérez facilement vos relations locataires",
    icon: Users,
    color: "text-secondary",
    bgColor: "bg-secondary/10",
    items: [
      "Dossiers locataires",
      "Baux numériques",
      "Communication intégrée",
      "Quittances automatiques"
    ]
  },
  {
    title: "Comptabilité Simplifiée",
    description: "Suivez revenus et dépenses en temps réel",
    icon: BarChart3,
    color: "text-accent",
    bgColor: "bg-accent/10",
    items: [
      "Suivi des loyers",
      "Rapports fiscaux",
      "Tableaux de bord",
      "Export comptable"
    ]
  }
]

const modules = [
  {
    icon: LuCreditCard,
    title: "Encaissements sécurisés",
    description: "Stripe Checkout intégré, webhooks Express et factures automatiques.",
  },
  {
    icon: LuMailCheck,
    title: "Relances intelligentes",
    description: "Templates dynamiques, envoi SMTP et logs Firebase pour vos rappels.",
  },
  {
    icon: LuCalendarCheck,
    title: "Opérations terrain",
    description: "Planning visites, interventions prestataires et tâches multi-sites.",
  },
  {
    icon: LuFileText,
    title: "Conformité documentaire",
    description: "Contrats e-signés, archivage sécurisé et piste d’audit RGPD.",
  },
  {
    icon: LuChartBar,
    title: "Reporting & API",
    description: "Exports financiers, dashboards PDF et API ouvertes.",
  },
  {
    icon: LuUsers,
    title: "Support réseau",
    description: "Accompagnement Leader World Perfect, formation et SLA.",
  },
];

const pricingPlans = [
  {
    name: "Starter",
    price: "49 € / mois",
    description: "Pour les bailleurs individuels (< 20 lots).",
    features: [
      "Dashboard Locatus",
      "Rappels SMTP planifiés",
      "Support email",
      "Import CSV / Excel",
    ],
    cta: { label: "Créer un compte", href: "/register" },
  },
  {
    name: "Pro",
    price: "129 € / mois",
    description: "Pour Leader World Perfect et réseaux multi-sites.",
    features: [
      "Jusqu’à 100 lots",
      "Stripe Checkout + Nodemailer",
      "Reporting avancé",
      "API & webhooks",
      "Support prioritaire",
    ],
    highlighted: true,
    cta: { label: "Parler à un expert", href: "mailto:yapomariedanielle0@gmail.com?subject=Plan%20Pro" },
  },
  {
    name: "Entreprise",
    price: "Sur devis",
    description: "Multi-structures, SLA renforcé et intégrations dédiées.",
    features: [
      "Lots illimités",
      "Connecteurs comptables",
      "Chef de projet dédié",
      "Formation sur site",
      "SLA 99,5 %",
    ],
    cta: { label: "Obtenir un devis", href: "mailto:yapomariedanielle0@gmail.com?subject=Plan%20Entreprise" },
  },
];

const stats = [
  { icon: LuBuilding2, value: "1 200+", label: "lots pilotés pour Leader World Perfect" },
  { icon: LuUsers, value: "450", label: "locataires suivis en temps réel" },
  { icon: LuStar, value: "98%", label: "loyers encaissés à échéance" },
  { icon: LuClock6, value: "3h / dossier", label: "de tâches répétitives économisées" },
];

export default function LandingPage() {
  return (
    <main className="bg-gradient-to-b from-sky-50 via-white to-slate-50 text-slate-900">
      <LandingHeader />
      <HeroSection />
      <ValueSection />
      <FeaturesSection />
      <PricingSection />
      <StatsSection />
      <CallToAction />
      <LandingFooter />
    </main>
  );
}

function LandingHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-white/60 bg-white/90 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link href="/" aria-label="Locatus" className="relative block h-16 w-16 md:h-24 md:w-24">
          <Image src="/locatus-logo.png" alt="Locatus" fill className="object-contain" priority />
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          {navLinks.map((link) => (
            <a key={link.href} href={link.href} className="text-sm font-medium text-slate-600 hover:text-sky-700">
              {link.label}
            </a>
          ))}
          <a href="mailto:yapomariedanielle0@gmail.com" className="text-sm font-medium text-slate-600 hover:text-sky-700">
            Contact
          </a>
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <Link href="/login" className="text-sm font-semibold text-slate-600 hover:text-sky-700">
            Connexion
          </Link>
          <Link
            href="/register"
            className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-200 transition hover:bg-sky-500"
          >
            Essai gratuit
          </Link>
        </div>
        <button
          aria-label="Menu"
          className="text-slate-700 md:hidden"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
        >
          {mobileMenuOpen ? <LuX className="h-6 w-6" /> : <LuMenu className="h-6 w-6" />}
        </button>
      </div>
      {mobileMenuOpen && (
        <nav className="border-t border-slate-100 bg-white px-4 py-6 md:hidden">
          <div className="flex flex-col gap-4">
            {[...navLinks, { href: "mailto:yapomariedanielle0@gmail.com", label: "Contact" }].map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium text-slate-600 hover:text-sky-700"
              >
                {link.label}
              </a>
            ))}
            <div className="flex flex-col gap-2 border-t border-slate-100 pt-4">
              <Link
                href="/login"
                className="rounded-full border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-600 text-center"
                onClick={() => setMobileMenuOpen(false)}
              >
                Connexion
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white text-center"
                onClick={() => setMobileMenuOpen(false)}
              >
                Essai gratuit
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

function HeroSection() {
  return (

    <>
    {/* <section className="relative overflow-hidden px-4 py-16 md:py-24">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(14,116,210,0.2),_transparent_55%)]" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
        <div className="space-y-8">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-4 py-1 text-xs uppercase tracking-[0.3em] text-slate-600">
              Suite premium pour bailleurs
            </span>
            <h1 className="text-4xl font-semibold leading-tight text-slate-900 md:text-5xl">
              Locatus : la plateforme Leader World Perfect
            </h1>
            <p className="text-lg text-slate-600">
              Automatisez les encaissements Stripe, les relances Nodemailer et la coordination terrain depuis un seul cockpit relié
              à Firebase.
            </p>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row">
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-sky-200 transition hover:bg-sky-500"
            >
              Accéder à la plateforme
              <LuArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="mailto:yapomariedanielle0@gmail.com?subject=Demande%20de%20d%C3%A9mo"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-sky-400 hover:text-sky-700"
            >
              <LuPlay className="h-4 w-4" />
              Organiser une démo
            </a>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {heroStats.map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-white bg-white/90 p-4 shadow-lg shadow-slate-100/80">
                <p className="text-2xl font-semibold text-slate-900">{stat.value}</p>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="relative">
          <div className="rounded-3xl border border-sky-100 bg-white p-6 shadow-2xl shadow-sky-100/70">
            <div className="rounded-2xl bg-gradient-to-br from-sky-100 via-white to-indigo-100 p-6 text-sm text-slate-700">
              <p className="text-xs uppercase tracking-[0.4em] text-slate-500">Tableau de bord</p>
              <h3 className="mt-2 text-xl font-semibold text-slate-900">Vue consolidée</h3>
              <ul className="mt-4 space-y-2">
                <li className="flex items-center gap-2 text-sm">
                  <LuBell className="h-4 w-4 text-sky-600" />
                  Relances SMTP programmées
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <LuCalendarCheck className="h-4 w-4 text-emerald-600" />
                  Interventions et visites planifiées
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <LuCreditCard className="h-4 w-4 text-indigo-600" />
                  Paiements Stripe et quittances
                </li>
              </ul>
            </div>
          </div>
          <div className="absolute -top-6 -right-4 h-24 w-24 rounded-full bg-sky-100 blur-3xl" />
          <div className="absolute -bottom-6 -left-4 h-32 w-32 rounded-full bg-indigo-100 blur-3xl" />
        </div>
      </div>
    </section> */}

      <section className="relative overflow-hidden bg-gradient-to-b from-background to-muted/20 py-20 md:py-32">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="space-y-8 animate-fade-in-up">
              <div className="space-y-4">
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-balance">
                   Locatus : la plateforme Leader World Perfect
                </h1>
                <p className="text-lg md:text-xl text-muted-foreground text-pretty leading-relaxed">
                  Automatisez les encaissements Stripe, les relances Nodemailer et la coordination terrain depuis un seul cockpit relié
              à Firebase.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2">
                  Commencer gratuitement
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button size="lg" variant="outline" className="gap-2">
                  <Play className="h-4 w-4" />
                  Voir la démo
                </Button>
              </div>
            </div>

            {/* Right Image/Mockup */}
            <div className="relative animate-fade-in-up delay-100">
              <div className="relative aspect-[4/3] rounded-2xl bg-gradient-to-br from-primary/10 via-secondary/10 to-accent/10 p-8 shadow-2xl">
                <img
                  src="/9413674803f05445b1608f6be202cea86a818ba1-2400x2400.avif"
                  alt="LocaGest Dashboard"
                  className="rounded-lg shadow-lg w-full h-full object-cover"
                />
              </div>
              {/* Floating elements */}
              <div className="absolute -top-4 -right-4 h-24 w-24 rounded-full bg-primary/20 blur-3xl" />
              <div className="absolute -bottom-4 -left-4 h-32 w-32 rounded-full bg-secondary/20 blur-3xl" />
            </div>
          </div>
        </div>
      </section>
    </>

  );
}

function ValueSection() {
  return (
    <section className="mx-auto mt-6 grid max-w-6xl gap-6 px-4 md:grid-cols-3">
      {valuePropositions.map((item) => (
        <article key={item.title} className="rounded-3xl border border-sky-100 bg-white p-6 shadow-lg shadow-sky-100/70">
          <p className="text-xs uppercase tracking-[0.35em] text-sky-500">Gestion locative</p>
          <h3 className="mt-3 text-xl font-semibold text-slate-900">{item.title}</h3>
          <p className="mt-2 text-sm text-slate-600">{item.detail}</p>
        </article>
      ))}
    </section>
  );
}

function FeaturesSection() {
  return (
    <section id="fonctionnalites" className="py-16">
      <div className="mx-auto max-w-6xl px-4">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.4em] text-slate-500">Fonctionnalités clés</p>
          <h2 className="mt-3 text-3xl font-semibold text-slate-900">Tout ce qu’il faut pour vos équipes terrain et finance.</h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mt-10">
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <Card
                key={index}
                className="p-8  shadow-blue-100 transition-all duration-300 hover:-translate-y-1 border-border/50"
              >
                <div className="space-y-6">
                  {/* Icon */}
                  <div className={`${feature.bgColor} w-14 h-14 rounded-xl flex items-center justify-center`}>
                    <Icon className={`h-7 w-7 ${feature.color}`} />
                  </div>

                  {/* Content */}
                  <div className="space-y-3">
                    <h3 className="text-2xl font-bold">{feature.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">
                      {feature.description}
                    </p>
                  </div>

                  {/* Feature List */}
                  <ul className="space-y-2">
                    {feature.items.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm">
                        <div className={`h-1.5 w-1.5 rounded-full ${feature.bgColor}`} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>
            )
          })}
        </div>
        <div id="modules" className="mt-16 space-y-6">
          <div className="text-center">
            <p className="text-xs uppercase tracking-[0.4em] text-slate-500">Modules Locatus</p>
            <h3 className="mt-3 text-2xl font-semibold text-slate-900">Relié à Stripe, Firebase et Nodemailer.</h3>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {modules.map((module) => {
              const Icon = module.icon;
              return (
                <article key={module.title} className="rounded-3xl border border-slate-100 bg-slate-50 p-6 shadow-inner shadow-white">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-white p-3 shadow-sm">
                      <Icon className="h-5 w-5 text-sky-600" />
                    </div>
                    <h4 className="text-lg font-semibold">{module.title}</h4>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">{module.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function PricingSection() {
  return (
    <section id="tarifs" className="bg-white/80 py-16">
      <div className="mx-auto max-w-6xl px-4">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.4em] text-slate-500">Tarification</p>
          <h3 className="mt-3 text-3xl font-semibold text-slate-900">Des plans adaptés à chaque niveau de maturité.</h3>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {pricingPlans.map((plan) => (
            <article
              key={plan.name}
              className={`rounded-3xl border p-6 ${plan.highlighted
                ? "border-sky-400 bg-gradient-to-b from-sky-50 via-white to-sky-100 shadow-2xl shadow-sky-200/80 scale-[1.02]"
                : "border-slate-100 bg-white shadow-lg shadow-sky-100/60"
                }`}
            >
              {plan.highlighted && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-600/10 px-3 py-1 text-xs font-semibold text-sky-700">
                  <LuStar className="h-3 w-3" />
                  Plan recommandé
                </span>
              )}
              <h4 className="mt-4 text-2xl font-semibold">{plan.name}</h4>
              <p className="text-sm text-slate-600">{plan.description}</p>
              <p className="mt-4 text-3xl font-semibold text-slate-900">{plan.price}</p>
              <ul className="mt-4 space-y-2 text-sm text-slate-600">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <LuCheck className="mt-1 h-4 w-4 text-sky-600" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={plan.cta.href}
                className={`mt-6 block rounded-full px-5 py-3 text-center text-sm font-semibold ${plan.highlighted
                  ? "bg-sky-600 text-white shadow-lg shadow-sky-200"
                  : "border border-slate-200 text-slate-700 hover:border-sky-400 hover:text-sky-700"
                  }`}
              >
                {plan.cta.label}
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function StatsSection() {
  return (
    <section className="py-16">
      <div className="mx-auto max-w-6xl px-4">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-3xl border border-slate-100 bg-white p-6 text-center shadow shadow-slate-100">
                <Icon className="mx-auto h-8 w-8 text-sky-600" />
                <p className="mt-3 text-3xl font-semibold text-slate-900">{stat.value}</p>
                <p className="text-sm text-slate-600">{stat.label}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CallToAction() {
  return (
    <section className="bg-gradient-to-r from-sky-600 to-indigo-600 px-4 py-16 text-white">
      <div className="mx-auto max-w-3xl text-center space-y-6">
        <h2 className="text-3xl font-semibold">Passez votre gestion locative en pilote automatique</h2>
        <p className="text-white/90">
          Déploiement en 48h, import des lots, paramétrage Stripe et accompagnement personnalisé pour votre réseau.
        </p>
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/register"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-sky-700 shadow-lg"
          >
            Démarrer un essai gratuit
            <LuArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="mailto:yapomariedanielle0@gmail.com?subject=Projet%20Locatus"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/60 px-6 py-3 text-sm font-semibold text-white"
          >
            <LuShield className="h-4 w-4" />
            Contacter nos équipes
          </a>
        </div>
      </div>
    </section>
  );
}

function LandingFooter() {
  return (
    <footer className="border-t border-slate-100 bg-white px-4 py-10 text-sm text-slate-600">
      <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-4">
        <div className="space-y-2">
          <Link href="/" aria-label="Locatus" className="relative block h-16 w-16 md:h-20 md:w-20">
            <Image src="/locatus-logo.png" alt="Locatus" fill className="object-contain" />
          </Link>
          <p>Suite pensée pour Leader World Perfect : encaissements Stripe, relances SMTP et cockpit Firebase.</p>
        </div>
        <div>
          <h4 className="font-semibold text-slate-900">Produit</h4>
          <ul className="mt-3 space-y-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="hover:text-sky-700">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-slate-900">Entreprise</h4>
          <ul className="mt-3 space-y-1">
            <li>
              <a href="mailto:yapomariedanielle0@gmail.com" className="hover:text-sky-700">
                Contact
              </a>
            </li>
            <li>
              <a href="mailto:support@immosphere360.com" className="hover:text-sky-700">
                Support
              </a>
            </li>
            <li>
              <Link href="/api" className="hover:text-sky-700">
                Docs API
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-slate-900">Légal</h4>
          <ul className="mt-3 space-y-1">
            <li>
              <Link href="/mentions-legales" className="hover:text-sky-700">
                Mentions légales
              </Link>
            </li>
            <li>
              <Link href="/cgu" className="hover:text-sky-700">
                CGU
              </Link>
            </li>
            <li>
              <Link href="/confidentialite" className="hover:text-sky-700">
                Confidentialité
              </Link>
            </li>
            <li>
              <Link href="/cookies" className="hover:text-sky-700">
                Cookies
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-8 flex max-w-6xl flex-col gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} Locatus — tous droits réservés.</p>
        <div className="flex gap-4">
          <a href="#" className="hover:text-sky-700">
            LinkedIn
          </a>
          <a href="#" className="hover:text-sky-700">
            Twitter
          </a>
          <a href="#" className="hover:text-sky-700">
            Facebook
          </a>
        </div>
      </div>
    </footer>
  );
}
