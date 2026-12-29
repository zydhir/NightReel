# Nightreel on Cloudflare: one-time setup

Accounts, sync, admin and Group Pick rooms run in `cloudflare/worker.js`, with a D1 database. Run everything from the project folder.

1. **Sign in:** `npx wrangler login`
2. **Create the database:** `npx wrangler d1 create nightreel`, then put the id it prints in `wrangler.jsonc` (replace `PASTE-ID-HERE`). The id is not a secret.
3. **Create the tables:** `npx wrangler d1 migrations apply nightreel --remote`
4. **Set the server secret** (32+ random characters, never saved in this folder): `npx wrangler secret put AUTH_SECRET`
   If this secret is ever changed or lost, every email password and recovery code stops working.
5. **Google / Discord (optional):** `npx wrangler secret put` for `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`.
   In the Google and Discord dashboards, set the redirect address to
   `https://nightreel.zydhir2x11.workers.dev/api/auth/google/callback` and `https://nightreel.zydhir2x11.workers.dev/api/auth/discord/callback`.
6. **Go live:** push to `main`.

## Make yourself the admin
Use the account's ID, never its email: anyone can sign up with an email that isn't theirs.

1. On the live site, create your account with **email and password** (not Google or Discord). Admin asks for that password again.
2. Open `/account#admin`. It says "Not available" and shows **your account ID**. Copy it.
3. `npx wrangler d1 execute nightreel --remote --command "INSERT INTO admins VALUES('YOUR-ACCOUNT-ID')"`
4. Reload the page and type your password.

## Try it on this PC
Create a `.dev.vars` file with `AUTH_SECRET=` and 32+ random characters, then run `npx wrangler d1 migrations apply nightreel --local` and `npx wrangler dev`.
Check it with `node tests/backend.test.mjs http://localhost:8787`.
