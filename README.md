# Clayton's runs

One page: a map of recent runs and the list of them, from Garmin Connect. Published at https://claytonhorning.com.
`npm run dev` starts it locally. Without a working Garmin key it shows made-up runs marked "Sample".

## Connect Garmin

1. Create a key at https://connect.garmin.com/app/settings/personalApiToken
2. Paste it into `.env.local` (copy `.env.example` if that file is missing).
3. `npm run garmin:check` confirms it works.
4. Pushing to `main` rebuilds the page with your latest runs and publishes it (`.github/workflows/deploy.yml`).
   It needs two repo secrets: `GARMIN_API_KEY` and `CLOUDFLARE_API_TOKEN`. `npm run deploy` does the same from your Mac.

Keys last up to one year. Garmin emails you about a week before one expires; replace it in `.env.local` and in the repo secret.

## Good to know

- It shows the 30 latest runs as of the last deploy. If Garmin can't be reached, the deploy stops and the live page stays as it was.
- Every place a recent run started or ended is hidden on all routes, so the map doesn't show where you live.
  Set the distance with `HIDE_METERS` in `lib/route.ts`.
- Activity names, start times and heart rate are never used.
- The background map comes from OpenFreeMap, which needs no key.
