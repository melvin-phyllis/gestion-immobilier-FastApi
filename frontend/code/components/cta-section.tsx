import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Shield } from 'lucide-react'

export function CtaSection() {
  return (
    <section className="py-20 md:py-32 bg-gradient-to-br from-primary via-primary to-primary/90 text-primary-foreground">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto text-center space-y-8">
          <div className="space-y-4">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
              Passez votre gestion locative en pilote automatique
            </h2>
            <p className="text-lg md:text-xl text-primary-foreground/90 text-pretty leading-relaxed">
              Déploiement en 48h, import de vos lots, paramétrage Stripe/Nodemailer et accompagnement par nos équipes.
            </p>
          </div>

          <div className="flex flex-col items-center gap-4">
            <Button
              size="lg"
              variant="secondary"
              className="bg-background text-foreground hover:bg-background/90 gap-2 text-lg px-8"
              asChild
            >
              <Link href="/register">
                Démarrer un essai gratuit
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>

            <div className="flex items-center gap-2 text-sm text-primary-foreground/80">
              <Shield className="h-4 w-4" />
              <span>Sans engagement • Support Leader World Perfect</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
