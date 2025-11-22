import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Check, Star } from 'lucide-react'

const plans = [
  {
    name: "Starter",
    price: "32 142 F CFA",
    period: "mois",
    description: "Pour les bailleurs individuels jusqu'à 20 lots",
    features: [
      "Jusqu'à 20 lots",
      "Dashboard Locatus",
      "Rappels SMTP planifiés",
      "Support email"
    ],
    cta: { label: "Créer un compte", href: "/register" },
    popular: false
  },
  {
    name: "Pro",
    price: "84 619 F CFA",
    period: "mois",
    description: "Pour Leader World Perfect et les réseaux multi-sites",
    features: [
      "Jusqu'à 100 lots",
      "Stripe Checkout + Nodemailer",
      "Reporting avancé",
      "API Firebase & webhooks",
      "Support prioritaire"
    ],
    cta: { label: "Parler à un expert", href: "mailto:contact@locatus.com?subject=Plan%20Pro" },
    popular: true
  },
  {
    name: "Entreprise",
    price: "Sur mesure",
    period: "",
    description: "Multi-structures, SLA renforcé et intégrations dédiées",
    features: [
      "Lots illimités",
      "Connecteurs comptables",
      "Chef de projet dédié",
      "SLA 99,5 %",
      "Formation sur site"
    ],
    cta: { label: "Obtenir un devis", href: "mailto:contact@locatus.com?subject=Plan%20Entreprise" },
    popular: false
  }
]

export function PricingSection() {
  return (
    <section id="tarifs" className="py-20 md:py-32 bg-muted/20">
      <div className="container mx-auto px-4">
        <div className="text-center space-y-4 mb-16">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
            Tarifs transparents et flexibles
          </h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <Card
              key={index}
              className={`p-8 relative ${
                plan.popular
                  ? "border-primary shadow-xl scale-105 bg-card"
                  : "border-border/50"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-semibold flex items-center gap-1">
                    <Star className="h-3 w-3 fill-current" />
                    POPULAIRE
                  </span>
                </div>
              )}

              <div className="space-y-6">
                {/* Header */}
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold">{plan.name}</h3>
                  <p className="text-sm text-muted-foreground">{plan.description}</p>
                </div>

                {/* Price */}
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  {plan.period && <span className="text-muted-foreground">/{plan.period}</span>}
                </div>

                {/* Features */}
                <ul className="space-y-3">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <Check className={`h-5 w-5 shrink-0 mt-0.5 ${plan.popular ? "text-primary" : "text-muted-foreground"}`} />
                      <span className="text-sm leading-relaxed">{feature}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <Button
                  className="w-full"
                  variant={plan.popular ? "default" : "outline"}
                  size="lg"
                  asChild
                >
                  <Link href={plan.cta.href}>{plan.cta.label}</Link>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
