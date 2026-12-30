Set up my own version of claytonhorning.com: a cabin that my GitHub contributions build and mountains that my Garmin runs raise, starting over every month.

Start from this code: https://github.com/claytonhorning/clayton-runs (MIT license; keep the LICENSE file). Read its README first.

## Ask me first
Ask me these together, then wait for my answers:
1. The name to show on the site
2. My GitHub username
3. My monthly goals (default: 20 days with a GitHub contribution, and 40 miles run)
4. Links to show: email, GitHub, X or others
5. Where to publish it (default: Cloudflare, on a free workers.dev address), and my domain if I have one

## Make it mine
Clone the code into a new folder, with a fresh Git history. Then change everything that belongs to Clayton:
- My GitHub username in `lib/activity.ts`, and my links in `lib/links.ts`.
- My name in the pages, and in `site/name.js`, which writes it in clouds. That file only has the letters in "Clayton Horning", so draw any others my name needs, and check that it fits on a phone. Change the page title and the line about me in `lib/page.ts` too. Search the whole project for "clayton" and "Horning" so none is missed, but leave the LICENSE as it is.
- Everything about Clayton in `lib/about.ts`: the "About me" pop-up, the site address, the description and the facts for search engines. Ask me what to say; don’t make anything up.
- The message box: my address in `wrangler.jsonc` and `lib/links.ts`, and the sending address in `worker.ts`. It needs my own domain set up in Cloudflare Email Service and my address verified there. Without a domain, take the form out and keep the email link.
- My goals in `site/goals.js`.
- In `site/places.js`, start at the current month and move the places to the months from now on.
- The project name in `wrangler.jsonc`, and the Cloudflare account ID in `.github/workflows/deploy.yml`. Never publish with the ones that are there.
- Delete `site/watch.jpg`; a drawing takes its place until I add my own photo.
- The face in `site/face.js` is Clayton's. Ask me for a photo and make the grid of numbers from it, then run `node scripts/icon.ts` to draw the site icon from it. Or take the face out, and make a different `site/icon.svg` and `site/icon.png`.
- Rewrite `lib/how.ts` (the pop-up behind "Use this for your site") and the README in my words. In the pop-up, keep a link to the original code.
- For shared links: the description and X name in `lib/page.ts`. The build takes the picture itself, so check the ones in `out/share`.

## Connect my accounts
- **Garmin:** send me to https://connect.garmin.com/app/settings/personalApiToken to create a key. Never ask me to paste it into this chat. Create `.env.local` from `.env.example` and tell me to paste it there myself. Then run `npm run garmin:check`.
- **GitHub:** the build uses the GitHub CLI, so check that I'm signed in with `gh auth status`. Private work counts only if "Private contributions" is turned on for my GitHub profile, so tell me that.
- Only the date and distance of each run may be used. Never add locations, times of day or heart rate to the page.

If Garmin or GitHub has changed how it works, check their current documentation instead of guessing.

## Show me, then publish
1. Run the tests, then `npm run dev`, and check the page in a browser at computer and phone size, in day and night. `npm run sample` shows a finished month with made-up days.
2. Show it to me, and ask before you create a repository or publish anything.
3. Walk me through adding the two repo secrets, `GARMIN_API_KEY` and `CLOUDFLARE_API_TOKEN`. Have me paste them into GitHub myself.
4. Publish it, then make sure it also rebuilds once a day so new runs and contributions show up on their own.
5. Finish by telling me how to change my goals and what to do when the Garmin key expires.
