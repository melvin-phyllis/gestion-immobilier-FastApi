This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

### Environment configuration

Copy `.env.local.example` to `.env.local` before starting the frontend so that calls pass par l'API Express :

```ini
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_FIREBASE_API_KEY=xxxxx
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=xxxxx
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://votre-projet.firebaseio.com
# ...autres variables Firebase deja en place
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_EMAIL_LOGO_URL=https://votre-domaine.com/logo.png
NEXT_PUBLIC_EMAILJS_SERVICE_ID=service_xxxxx
NEXT_PUBLIC_EMAILJS_TEMPLATE_ID=template_paiement
NEXT_PUBLIC_EMAILJS_MESSAGES_TEMPLATE_ID=template_messages
NEXT_PUBLIC_EMAILJS_PUBLIC_KEY=public_key_xxxxx
```

L’API Express doit aussi disposer de `FIREBASE_DATABASE_URL` (et éventuellement `FIREBASE_DATABASE_SECRET`) pour proxifier les accès vers Firebase. Sans ces variables, le frontend ne pourra plus contacter Firebase directement. Reportez-vous à `backend/.env.example`.

> Pour la messagerie EmailJS, l’ID du template actif est `template_trv2ozc` — renseigne-le dans `NEXT_PUBLIC_EMAILJS_MESSAGES_TEMPLATE_ID`.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
