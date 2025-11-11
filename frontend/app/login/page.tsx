'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { GrFormView, GrFormViewHide } from "react-icons/gr";
import { FcGoogle } from "react-icons/fc";
import { toast } from "react-toastify";
import { authStorage, loginRequest, loginWithGoogle } from "../../lib/auth-client";

const LoginPage = () => {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);
    const form = new FormData(event.currentTarget);
    const payload = {
      email: String(form.get("email") || "").trim(),
      password: String(form.get("password") || ""),
    };
    try {
      const session = await loginRequest(payload);
      authStorage.setSession(session);
      toast.success("Connexion reussie.");
      router.push("/dashbord");
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Impossible de se connecter.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isGoogleSubmitting || isSubmitting) return;
    setError(null);
    setIsGoogleSubmitting(true);
    try {
      const session = await loginWithGoogle();
      authStorage.setSession(session);
      toast.success("Connexion Google reussie.");
      router.push("/dashbord");
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Impossible de se connecter avec Google.";
      setError(message);
      toast.error(message);
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  return (
    <main
      className="relative flex min-h-screen items-center justify-center bg-cover bg-center bg-fixed px-4 py-12"
      style={{ backgroundImage: "url('/dashboard-bg.jpg')" }}
    >
      <div className="absolute inset-0 bg-slate-950/70" aria-hidden="true" />

      <div className="card relative w-full max-w-md border border-base-200/70 bg-base-100/95 shadow-2xl backdrop-blur">
        <div className="card-body p-8">
          <div className="mb-6 text-center">
            <span className="badge badge-outline border-brand-600/60 text-[0.6rem] font-semibold uppercase tracking-[0.25em] text-brand-600">
              Portail proprietaires
            </span>
            <h1 className="mt-3 text-2xl font-semibold text-base-content">Connexion securisee</h1>
            <p className="text-sm text-base-content/70">Accedez a votre espace de gestion locative.</p>
          </div>

          <form className="space-y-5 text-sm" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-base-content/60">Adresse email</span>
              <label className="input input-bordered flex items-center gap-3 rounded-2xl text-sm shadow-sm">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  className="size-5 text-base-content/60"
                  aria-hidden="true"
                >
                  <path
                    fill="currentColor"
                    d="M20 4v16H4V4zm2-2H2v20h20zM7 7h10v2H7zm0 4h10v2H7zm0 4h10v2H7z"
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
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  className="size-5 text-base-content/60"
                  aria-hidden="true"
                >
                  <path
                    fill="currentColor"
                    d="M17 11h1a2 2 0 0 1 2 2v7H4v-7a2 2 0 0 1 2-2h1V9a5 5 0 0 1 10 0zm-2 0V9a3 3 0 0 0-6 0v2z"
                  />
                </svg>
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Mot de passe"
                  required
                  className="grow bg-transparent placeholder:text-base-content/40"
                  autoComplete="current-password"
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

            {error ? <p className="text-sm text-rose-500">{error}</p> : null}

            <div className="space-y-3">
              <button
                type="submit"
                className="btn btn-primary btn-block rounded-2xl text-sm font-semibold"
                disabled={isSubmitting || isGoogleSubmitting}
              >
                {isSubmitting ? "Connexion..." : "Se connecter"}
              </button>
              <button
                type="button"
                onClick={handleGoogleLogin}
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
                Pas encore de compte ?{" "}
                <Link href="/register" className="font-semibold text-brand-600 hover:underline">
                  Creer un compte
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
};

export default LoginPage;
