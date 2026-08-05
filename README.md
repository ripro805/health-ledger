# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Migrations & deployment

This project keeps SQL migrations in `supabase/migrations`. To apply migrations locally or from CI, set `DATABASE_URL` (or `PG_CONNECTION`) and run the migration helper:

```bash
# set env (example)
export DATABASE_URL="postgresql://user:pass@host:5432/dbname"
npm run migrate
```

The migration runner executes `.sql` files in `supabase/migrations` in filename order inside a transaction.

Environment variables
- Copy `.env.example` to `.env` for local development and fill values. DO NOT commit `.env` with real secrets.
- Required vars used by this project:
	- `RESEND_API_KEY` — your Resend API key for sending activation/reset emails
	- `SITE_ORIGIN` — base origin used in email links (e.g. `https://app.example.com`)
	- `SESSION_SECRET` — a secure random string used for session encryption
	- `DATABASE_URL` — Postgres connection string for running migrations

Deployment
- Add the above variables as environment variables in your hosting provider (Vercel/Netlify) — set them in Project Settings → Environment Variables.
- Make sure to run migrations against your production DB before starting the app (or run them from a CI step).


## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
