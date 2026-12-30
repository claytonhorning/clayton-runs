import { urls } from "./links.ts";

export const SITE = "https://claytonhorning.com", NAME = "Clayton Horning";
/** What search results show under the title. They cut it off after about 155 characters. */
export const ABOUT = "Clayton Horning is a product manager in Chicago, IL, working with AI products. He’s into the outdoors, running, robotics, AI and good coffee.";

/** The pop-up about me. Opens at `/#about`. */
export const about = `<dialog id="about" aria-labelledby="about-title">
<div class="sheet">
<div class="bar-top">
<h2 id="about-title">About me</h2>
<button type="button" class="close" aria-label="Close"><svg viewBox="0 0 24 24" width="1.375rem" height="1.375rem" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
</div>
<div class="story">
<p>I’m Clayton Horning. I live in Chicago, IL, and I’m a product manager working with AI products.</p>
<p>I like staying up to date on cutting-edge tech, especially what’s new in robotics and AI. I also like getting outdoors, and the little things that still make us human, like drinking coffee, working out or going for a run.</p>
<p>This site has a bit of both. My days on GitHub build the cabin, my runs raise the mountains, and it all starts over every month. <a href="#use">Use this for your site</a></p>
</div>
</div>
</dialog>`;

/** Who the site is about, for search engines: https://developers.google.com/search/docs/appearance/structured-data/profile-page */
export const profile = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: `${SITE}/`,
  mainEntity: {
    "@type": "Person",
    "@id": `${SITE}/#person`,
    name: NAME,
    url: `${SITE}/`,
    image: `${SITE}/icon.png`,
    description: ABOUT,
    jobTitle: "Product Manager",
    homeLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: "Chicago", addressRegion: "IL", addressCountry: "US" } },
    knowsAbout: ["Product management", "Artificial intelligence", "Robotics"],
    sameAs: urls,
  },
});

/** Tells search engines where the list of pages is. */
export const robots = `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`;

/** The list of pages: the home page and every month so far. Only the first and the month going on still change. */
export const sitemap = (months: string[], today: string) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["", ...months].map((month) => `<url><loc>${SITE}/${month}</loc>${today.startsWith(month) ? `<lastmod>${today}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`;
