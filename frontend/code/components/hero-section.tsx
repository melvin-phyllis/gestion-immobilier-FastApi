import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Play } from 'lucide-react'

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-background to-muted/20 py-20 md:py-32">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="space-y-8 animate-fade-in-up">
            <div className="space-y-4">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-balance">
                La plateforme ImmoSphere 360 dédiée aux réseaux de bailleurs
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground text-pretty leading-relaxed">
                Automatisez les encaissements Stripe, les relances Nodemailer et le suivi des biens Firebase — un seul cockpit pour Leader World Perfect et vos équipes terrain.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2" asChild>
                <Link href="/login">
                  Accéder à la plateforme
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="gap-2" asChild>
                <a href="mailto:contact@immosphere360.com?subject=Demande%20de%20d%C3%A9mo">
                  <Play className="h-4 w-4" />
                  Organiser une démo
                </a>
              </Button>
            </div>
          </div>

          {/* Right Image/Mockup */}
          <div className="relative animate-fade-in-up delay-100">
            <div className="relative aspect-[4/3] rounded-2xl bg-gradient-to-br from-primary/10 via-secondary/10 to-accent/10 p-8 shadow-2xl">
              <img
                src="/property-management-dashboard.png"
                alt="ImmoSphere 360 – Dashboard gestion locative"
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
  )
}
