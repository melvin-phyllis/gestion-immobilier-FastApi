'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { GrFormView, GrFormViewHide } from "react-icons/gr";
import { FcGoogle } from "react-icons/fc";
import { toast } from "react-toastify";
import { loginWithGoogle, registerRequest, authStorage } from "../../lib/auth-client";

const RegisterPage = () => {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const confirmPassword = String(form.get("confirmPassword") || "");

    if (!name || !email || !password) {
      setError("Veuillez renseigner tous les champs.");
      toast.error("Veuillez renseigner tous les champs.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      toast.error("Les mots de passe ne correspondent pas.");
      return;
    }
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caracteres.");
      toast.error("Le mot de passe doit contenir au moins 8 caracteres.");
      return;
    }
    setIsSubmitting(true);
    try {
      await registerRequest({ name, email, password });
      toast.success("Compte cree. Verifiez votre boite mail pour activer votre acces.");
      router.push("/login");
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Impossible de creer le compte.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main
      className="relative flex min-h-screen items-center justify-center bg-cover bg-center bg-fixed px-4 py-12"
      style={{ backgroundImage: "url('/dashboard-bg.jpg')" }}
    >
      <div className="absolute inset-0 bg-slate-950/70" aria-hidden="true" />

      <div className="card relative w-full max-w-lg border border-base-200/70 bg-base-100/95 shadow-2xl backdrop-blur">
        <div className="card-body p-8">
          <div className="mb-6 text-center">
            <span className="badge badge-outline border-brand-600/60 text-[0.6rem] font-semibold uppercase tracking-[0.25em] text-brand-600">
              Portail proprietaires
            </span>
            <h1 className="mt-3 text-2xl font-semibold text-base-content">Creer un compte</h1>
            <p className="text-sm text-base-content/70">Rejoignez la plateforme ImmoSphere en quelques secondes.</p>
          </div>

          <form className="space-y-5 text-sm" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-base-content/60">Nom complet</span>
              <label className="input input-bordered flex items-center gap-3 rounded-2xl text-sm shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-5 text-base-content/60" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M12 2a5 5 0 0 1 5 5a5 5 0 1 1-10 0a5 5 0 0 1 5-5m0 10c-3.33 0-10 1.67-10 5v3h20v-3c0-3.33-6.67-5-10-5"
                  />
                </svg>
                <input
                  name="name"
                  type="text"
                  placeholder="Emilie Aubert"
                  required
                  className="grow bg-transparent placeholder:text-base-content/40"
                  autoComplete="name"
                />
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-base-content/60">Adresse email</span>
              <label className="input input-bordered flex items-center gap-3 rounded-2xl text-sm shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-5 text-base-content/60" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M12 13.5L3 7.5V18h18V7.5zM12 11L3 5h18zm0-9L2 6v12h20V6z"
                  />
                </svg>
                <input
                  name="email"
                  type="email"
                  placeholder="contact@immoplus.fr"
                  required
                  className="grow bg-transparent placeholder:text-base-content/40"
                  autoComplete="email"
                />
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-base-content/60">Mot de passe</span>
              <label className="input input-bordered flex items-center gap-3 rounded-2xl text-sm shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-5 text-base-content/60" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M17 11h1a2 2 0 0 1 2 2v7H4v-7a2 2 0 0 1 2-2h1V9a5 5 0 0 1 10 0zm-2 0V9a3 3 0 0 0-6 0v2z"
                  />
                </svg>
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="********"
                  required
                  className="grow bg-transparent placeholder:text-base-content/40"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="btn btn-ghost btn-circle btn-xs text-base-content/70 transition hover:text-base-content"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                >
                  {showPassword ? <GrFormViewHide className="size-5" /> : <GrFormView className="size-5" />}
                </button>
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-base-content/60">Confirmation</span>
              <label className="input input-bordered flex items-center gap-3 rounded-2xl text-sm shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-5 text-base-content/60" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M17 11h1a2 2 0 0 1 2 2v7H4v-7a2 2 0 0 1 2-2h1V9a5 5 0 0 1 10 0zm-2 0V9a3 3 0 0 0-6 0v2z"
                  />
                </svg>
                <input
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="********"
                  required
                  className="grow bg-transparent placeholder:text-base-content/40"
                  autoComplete="new-password"
                />
              </label>
            </div>

            {error ? <p className="text-sm text-rose-500">{error}</p> : null}

            <div className="space-y-3">
              <button
                type="submit"
                className="btn btn-primary btn-block rounded-2xl text-sm font-semibold"
                disabled={isSubmitting || isGoogleSubmitting}
              >
                {isSubmitting ? "Creation..." : "Creer le compte"}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (isGoogleSubmitting || isSubmitting) return;
                  setError(null);
                  setIsGoogleSubmitting(true);
                  try {
                    const session = await loginWithGoogle();
                    authStorage.setSession(session);
                    toast.success("Connexion Google reussie.");
                    router.push("/dashbord");
                  } catch (requestError) {
                    const message =
                      requestError instanceof Error ? requestError.message : "Impossible d utiliser Google pour le moment.";
                    setError(message);
                    toast.error(message);
                  } finally {
                    setIsGoogleSubmitting(false);
                  }
                }}
                disabled={isGoogleSubmitting || isSubmitting}
                className="btn btn-outline btn-block rounded-2xl text-sm font-semibold"
              >
                {isGoogleSubmitting ? (
                  "Connexion..."
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <FcGoogle className="size-5" />
                    Continuer avec Google
                  </span>
                )}
              </button>
              <p className="text-center text-xs text-base-content/60">
                Deja inscrit ?{" "}
                <Link href="/login" className="font-semibold text-brand-600 hover:underline">
                  Revenir a la connexion
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
};

export default RegisterPage;
