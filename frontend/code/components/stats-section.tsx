import { Users2, Building2, Star, Clock } from 'lucide-react'

const stats = [
  {
    icon: Building2,
    value: "1 200+",
    label: "lots pilotés pour Leader World Perfect",
    color: "text-primary"
  },
  {
    icon: Users2,
    value: "450",
    label: "locataires suivis en temps réel",
    color: "text-secondary"
  },
  {
    icon: Star,
    value: "98%",
    label: "loyers encaissés à échéance",
    color: "text-accent"
  },
  {
    icon: Clock,
    value: "3h / dossier",
    label: "de tâches répétitives économisées",
    color: "text-primary"
  }
]

export function StatsSection() {
  return (
    <section id="cas-leader" className="py-20 bg-background">
      <div className="container mx-auto px-4 space-y-12">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat, index) => {
            const Icon = stat.icon
            return (
              <div key={index} className="text-center space-y-3">
                <Icon className={`h-8 w-8 ${stat.color} mx-auto`} />
                <div className="text-4xl md:text-5xl font-bold">{stat.value}</div>
                <div className="text-muted-foreground text-sm">{stat.label}</div>
              </div>
            )
          })}
        </div>
        <div className="rounded-3xl border border-border/60 bg-muted/40 p-6 md:p-10 space-y-4">
          <h3 className="text-2xl font-semibold">Cas client : Leader World Perfect</h3>
          <p className="text-muted-foreground leading-relaxed">
            Leader World Perfect utilisait auparavant quatre outils pour gérer ses baux. ImmoSphere 360 centralise désormais
            l&apos;ensemble des informations (Firebase), automatise les relances SMTP et alimente Stripe pour les paiements.
            Résultat : un suivi consolidé, moins d&apos;impayés et des équipes qui se concentrent sur la relation locataire.
          </p>
        </div>
      </div>
    </section>
  )
}
