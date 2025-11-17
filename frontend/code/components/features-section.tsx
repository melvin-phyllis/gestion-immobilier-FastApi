import { Building2, Users2, CreditCard, MailCheck, Wrench, FileBarChart } from 'lucide-react'
import { Card } from "@/components/ui/card"

const features = [
  {
    title: "Pilotage des biens",
    description: "Firebase centralise fiches, documents et historique pour chaque lot Leader World Perfect.",
    icon: Building2,
    color: "text-primary",
    bgColor: "bg-primary/10",
    items: [
      "Vue globale propriétaire",
      "Suivi interventions/prestataires",
      "Documents et photos horodatés",
      "Scores d’occupation"
    ]
  },
  {
    title: "Relation locataire",
    description: "Templates multilingues, journal des messages et statut clair (Actif, En intégration, Retard).",
    icon: Users2,
    color: "text-secondary",
    bgColor: "bg-secondary/10",
    items: [
      "Fiches locataires + pièces",
      "Workflow onboarding",
      "Notes collaboratives",
      "Portail self-service"
    ]
  },
  {
    title: "Automatisation financière",
    description: "Stripe Checkout + Nodemailer = encaissements sécurisés et relances 100 % traçables.",
    icon: CreditCard,
    color: "text-accent",
    bgColor: "bg-accent/10",
    items: [
      "Liens de paiement Stripe",
      "Relances SMTP planifiées",
      "Historique des quittances",
      "Exports comptables & API"
    ]
  }
]

const modules = [
  {
    title: "Encaissements sécurisés",
    description: "Stripe Checkout intégré, webhooks Express et factures automatiques.",
    icon: CreditCard,
  },
  {
    title: "Relances intelligentes",
    description: "Nodemailer + templates dynamiques : emails personnalisés, logs Firebase.",
    icon: MailCheck,
  },
  {
    title: "Opérations terrain",
    description: "Workflow interventions, planning visites et suivi fournisseur.",
    icon: Wrench,
  },
  {
    title: "Reporting & API",
    description: "Exports comptables, dashboards PDF et API pour Leader World Perfect.",
    icon: FileBarChart,
  },
]

export function FeaturesSection() {
  return (
    <section id="fonctionnalites" className="py-20 md:py-32 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center space-y-4 mb-16">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
            Tout ce dont vous avez besoin pour gérer vos biens
          </h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <Card
                key={index}
                className="p-8 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-border/50"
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
          <div className="text-center space-y-2">
            <p className="text-sm uppercase tracking-[0.4em] text-muted-foreground">Modules ImmoSphere 360</p>
            <h3 className="text-2xl md:text-3xl font-semibold">Tout ce qui relie vos équipes terrain aux finances.</h3>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {modules.map((module) => {
              const Icon = module.icon
              return (
                <Card key={module.title} className="p-6 border-border/40">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <h4 className="text-lg font-semibold">{module.title}</h4>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                    {module.description}
                  </p>
                </Card>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
