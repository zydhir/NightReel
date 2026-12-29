# Nightreel

Movie, series and anime discovery site: trending titles, where to watch, trailers, your list and stats.
Plain HTML/CSS/JS with no build step. Data from [TMDB](https://www.themoviedb.org/); accounts and sync by a Cloudflare Worker with a D1 database.

## Deploy
Pushing `main` deploys to Cloudflare Workers. First-time setup (database, secrets, admin): `cloudflare/SETUP.md`.

## Files
`index.html` loads the styles in `css/` and the scripts in `js/` **in a fixed order**. Later files build on earlier ones, so keep that order.

## Adsterra ads
All four Adsterra units (**Social Bar**, **Native Banner**, **160×300 Sidebar Banner** via `ad-banner.html`, and **Smartlink**) are pre-configured in `js/ads.js` and `index.html`:
- **Changes for everyone (`#admin` → Ads / Announcement):** Site-wide switches (Master switch, Social Bar, Native Banner, `160×300` Banner, Smartlink mode/cap, Guests-only, Kids/Auth protections, and Site-wide Announcement) sync through the `site_config` table, and open tabs pick changes up within about 45 seconds.
- **Ad-free accounts (`#admin` → Ads → Ad-free accounts & Users):** Add any email address (or toggle directly from a user row in `#admin` → **Users**) so that account receives **zero ads** on every device.
- **Only affects you (`Your browser & admin controls`):** Pause ads on your own browser only, skip ads when signed into your admin account, or reset your local Smartlink cooldown without changing anything for visitors.
- **Automatic protections:** Sign-in (`#auth`), Admin (`#admin`), legal pages, and Kids profiles stay ad-free automatically.

## Embedded players

The Play button and episode list open a third-party player. The centered chooser switches between CineSrc, Cinextream and Vidy and remembers the selection in the browser. All use TMDB IDs; TV URLs include season and episode. The site accent color is passed to all three providers. CineSrc and Vidy support restoring a saved timestamp; Cinextream may start from the beginning because its documentation does not specify a resume parameter. Playback and progress events depend on the providers and can change or be unavailable. Switching providers reloads the video. Select TV episodes from Nightreel; Vidy’s built-in episode selector is disabled because its documentation does not specify episode-change events. Confirm that you have the rights to embed and stream the content, and review the providers' terms and privacy practices before deployment.
