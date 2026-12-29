# Deploy Clearloop

Do not put API keys in the repo. The public demo should run with the language model left off.

Clearloop needs no database and no login. State lives in memory. A restart returns the demo to the hero start.

## Environment

Leave these unset for the public demo:

- `LLM_API_KEY`
- `LLM_ENDPOINT`
- `LLM_MODEL`

The model turns on only when all three are set. The key is read from the environment and is never written to the log. Do not commit a `.env` file.

## Check before you host

From the project folder:

```bash
npm install
npm test
npm run typecheck
npm run build
npm start
```

Then open `/api/health`. It should return `ok: true` and `synthetic: true`. The story page is `/`. The case screen is `/app`. The regulator table is `/app/regulator`.

## Vercel, from your own account

1. Push the repo to your own Git host if it is not already there. This overnight pass does not push.
2. In Vercel, import that repo with your own account.
3. Leave the framework as Next.js.
4. Leave `LLM_API_KEY`, `LLM_ENDPOINT`, and `LLM_MODEL` unset.
5. Deploy.
6. Open the deployment URL, then `/api/health`, `/`, `/app`, and `/app/regulator`.
7. Confirm the header shows `SIMULATED DATA` and `Language model: off (mock)`.

Vercel memory is not shared across every server instance. A refresh can land on a fresh 09:00 case. That is acceptable for the public demo.

## Small VPS, from your own account

1. Install Node.js 20 or newer.
2. Copy the repo onto the server. Do not copy `.env` files that contain keys.
3. Run `npm install` and `npm run build`.
4. Run `npm start` or keep it running with your own process manager.
5. Put the app behind HTTPS with your own reverse proxy if the host is public.
6. Leave the three LLM variables unset.
7. Open `/api/health`, `/`, `/app`, and `/app/regulator`.

A process restart clears the in-memory case. Use Demo reset if the screen looks stale.

## What not to do

- Do not add a database for this prototype.
- Do not paste a key into the code or the README.
- Do not send real patient data to the demo.
- Do not mark any rule verified as part of hosting.
