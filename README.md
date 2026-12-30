# claytonhorning.com

One page showing a cabin that starts over every month. Each day of building (GitHub contributions) adds a step to
the cabin, and each day of running (Garmin Connect) raises the mountains behind it by the miles run. Point at any piece
to see the day that added it. Pieces still to be earned this month show as pale blocks. Extra
days add logs to a woodpile and sailboats to the water. A month that has not started is grey. Light mode is day and dark
mode is night; clicking the sun or moon switches.

- `build.ts` gets the data and writes the page to `out`.
- `site/main.js` runs the month arrows, the tooltip and the two meters with their heatmaps, and `site/style.css` has the look.
- `site/scene.js` draws the month with Three.js, using the shared pieces in `site/kit.js`.
- `site/name.js` writes the name in clouds. It has only the letters the name needs.
- `site/face.js` is the face in clouds, drawn from a grid of numbers: 0 is dark, 9 is white.
- `scripts/icon.ts` draws the tab and home screen icons, `site/icon.svg` and `site/icon.png`, from that same face. Run it after changing the face.
- `site/goals.js` has the goals: days of building for the cabin and miles for the mountains, for every month or just one.
- `lib/how.ts` is the "Use this for your site" pop-up, at `/#use`, with its look in `site/how.css`. Its picture is `site/watch.jpg`; without
  it, a drawing stands in. `site/prompt.md` is the prompt visitors copy to make their own.
- `lib/about.ts` is the "About me" pop-up, at `/#about`, and what search engines read: the description, who the site is about, `robots.txt` and `sitemap.xml`.
- `worker.ts` emails what visitors write in the message box, through Cloudflare Email Service.
- `lib/links.ts` has the email address it goes to, and the GitHub and X links.
- `scripts/share.ts` takes the picture X and others show for a shared link, with that month's landscape and progress. It runs in
  every build and needs Chrome. `site/card.css` has its look, and `lib/page.ts` has the words with it.
  Every month so far has its own address, like `/2026-12`, and its picture turns into a recap once the month is over.

## Places

`site/places.js` lists where each month is set, and where the site starts. Months without a place use the made-up
`site/places/coast.js`. The real ones share `site/places/lakeside.js`: land with water on both sides and mountains across it.
To add one, copy `site/places/lofoten.js`, add it to `site/scene.js`, and get its real mountains with a spot by the
water, the direction to look, and the nearest and farthest kilometers to include:

    node scripts/skyline.ts 67.948 13.133 290 site/places/lofoten.json 0.8 12
    node scripts/skyline.ts -44.6716 167.9257 304 site/places/milford.json 4.5 24
    node scripts/skyline.ts -41.047 -71.545 215 site/places/bariloche.json

`npm run sample` fills January 2027 with made-up days to see it finished; `SAMPLE=9,4 npm run sample` shows 9 days built
and 4 runs. `npm run build` goes back to the real days.

## Run it

`npm run dev` builds it and starts it locally. After a change, run `npm run build` and reload.
It needs the GitHub CLI signed in and a Garmin key.

## Connect Garmin

1. Create a key at https://connect.garmin.com/app/settings/personalApiToken
2. Paste it into `.env.local` (copy `.env.example` if that file is missing).
3. `npm run garmin:check` confirms it works.

Keys last up to one year. Garmin emails you about a week before one expires; replace it in `.env.local` and in the repo secret.

## Publish

Pushing to `main` rebuilds the page with the latest activity and publishes it (`.github/workflows/deploy.yml`).
It also does this every hour, so new runs and commits to other repos show up on their own.
It needs two repo secrets: `GARMIN_API_KEY` and `CLOUDFLARE_API_TOKEN`. `npm run deploy` does the same from your Mac.
If Garmin or GitHub can't be reached, the deploy stops and the live page stays as it was.

## Good to know

- Build is the calendar on the GitHub profile, plus commits to this repo. Other private work counts only if
  "Private contributions" is turned on for the profile.
- Only the date and distance of each run are used.
- Mountain heights come from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/): global GMTED2010 and SRTM terrain data
  courtesy of the U.S. Geological Survey.

## License

The code is under the [MIT license](LICENSE). The font, [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk), is under the SIL Open Font License.
