# claytonhorning.com

One page with a heatmap for each year: Run (Garmin Connect) and Build (GitHub contributions).
`build.ts` gets the data and writes one plain HTML page to `out`. The look is in `site/style.css`, the
grid in `site/year.js`, and the tooltip and year menu in `site/main.js`.

`npm run dev` builds it and starts it locally. After a change, run `npm run build` and reload.
It needs the GitHub CLI signed in and a Garmin key.

## Connect Garmin

1. Create a key at https://connect.garmin.com/app/settings/personalApiToken
2. Paste it into `.env.local` (copy `.env.example` if that file is missing).
3. `npm run garmin:check` confirms it works.

Keys last up to one year. Garmin emails you about a week before one expires; replace it in `.env.local` and in the repo secret.

## Publish

Pushing to `main` rebuilds the page with the latest activity and publishes it (`.github/workflows/deploy.yml`).
It needs two repo secrets: `GARMIN_API_KEY` and `CLOUDFLARE_API_TOKEN`. `npm run deploy` does the same from your Mac.
If Garmin or GitHub can't be reached, the deploy stops and the live page stays as it was.

## Good to know

- Build is the calendar on the GitHub profile, plus commits to this repo. Other private work counts only if
  "Private contributions" is turned on for the profile.
- Only the date and distance of each run are used.
