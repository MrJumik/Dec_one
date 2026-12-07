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

For local SQLite/PostgreSQL persistence, backup, and restore configuration, see [docs/13_Local_Data_Persistence.md](docs/13_Local_Data_Persistence.md). Create a timestamped backup with `npm run backup:local` or `npm run backup:local:postgres`.

### Security configuration

- `AUTH_SESSION_SECRET` is required in every environment; it signs the httpOnly actor session cookie. Use a unique random value (for example `openssl rand -hex 32`).
- Demo accounts are created only when demo mode is enabled **and** `NEXT_PUBLIC_DEMO_PASSWORD` is set. There is no built-in demo password. Do not enable demo mode in production.
- State-changing API requests are rejected when the browser sends a cross-site `Origin`.
- Failed logins are rate-limited per IP and email (five failures lock the pair for 15 minutes).
- Apply `supabase/migrations/20261127000000_security_hardening.sql` before deploying to Supabase; it removes temporary `anon` policies and tightens user/application/candidate policies.

### Browser extension (DEC ONE Bridge)

The `/api/bridge/v1` endpoints let the DEC ONE Bridge extension read the active vacancies available to the key owner and create candidates with a scoped API key. A candidate can be saved with a phone number or, when the phone is not exposed on the source page, with a `profileUrl`; the ATS keeps that link on the candidate card. When the source page exposes a photo, the extension downloads it and sends a bounded image `avatarDataUrl`; the ATS stores the image on the candidate and renders it as the avatar, with the original source link kept as `avatarUrl` metadata and an initials fallback. This survives expiring profile CDN links. If the source page exposes a PDF/DOCX/TXT resume, the extension downloads it and sends a bounded `resumeFile`; the ATS stores it as a `CV` document, screens its text into notes, experience, contacts and keywords, and keeps `resumeUrl` as import metadata. A read-only `GET /api/bridge/v1/candidates/lookup` plus an authoritative create-time check prevent duplicates across all bases (including archived records) by exact profile URL, normalized phone or email; matches outside the caller's access return only identity and recruiter fields. Admins and users individually granted **Use DEC ONE Bridge** issue and revoke their own keys in **Settings → Browser extension → Manage Bridge API keys** (`/settings/bridge-keys`); the raw key is shown once. The key is bound to the signed-in user and stays valid only while that user retains Bridge access and the required scope permissions. Revoking Bridge access disables the key immediately. A CLI fallback exists as `npm run bridge:api-key:create`.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
