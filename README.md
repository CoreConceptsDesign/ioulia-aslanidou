# Ioulia Aslanidou home page, two proposals

Two home page proposals for [iouliaaslanidou.gr](https://www.iouliaaslanidou.gr/), the site of Ioulia Aslanidou's architecture, interiors and yacht design office in Thessaloniki. Both use only the words, the mark, the project photos and the facts already on their site.

Prepared by Core Concepts. Thanasis and Kyro.

These are proposals, not the live site. They are plain HTML, CSS and JavaScript built with Vite, so their parts can be moved into any stack.

| Address | What it is |
|---|---|
| `/` | The chooser: both proposals side by side, and a link to today's site |
| `/a/` | Proposal A «Fold»: light paper and their teal hairline. The page is a sheet of their paper that folds away along the diagonal of their mark to uncover the Ennea rooftop; their own words beside a sketch that turns into its render; the four practices as a leaflet that opens flat as it rises; their projects as prints with folded corners; the Arrow as a drawing sheet with its title block; Ioulia's route; their clients' words; contact |
| `/b/` | Proposal B «Exhibition»: the work as a gallery show. Their name on the title wall with the four rooms as its directory, then large prints room by room (hospitality, homes and buildings, shops and airports, at sea), each with a wall label; the room you are in is named in the header; the studio, a visitors' book of their clients' words, contact and an index of every project |

## Run it

Needs Node 20 or newer.

```bash
npm install
npm run dev       # http://127.0.0.1:5963
npm run build     # static files in dist/
npm run preview   # serve dist/ at http://127.0.0.1:5964
```

`dist/` is a plain static site: any static host can serve it. Before a build for a real address, set it so the For machines files point there: `SITE=https://your-address npm run build`.

## What every page has

- **Music**: the bars button in the header. «Lounging By Moonlight» by Ahjay Stelino (Mixkit Stock Music Free License), in `public/media/music.mp3`.
- **Light and dark**: the circle button swaps the theme with a circle that grows from the button. The choice is kept per proposal.
- **Preloader from their mark**: plays once per visit. Add `?nopre` to the address to skip it.
- **Calm view**: add `?calm` to the address, or turn on reduced motion in the system, and every animation stops with everything in place.
- **For machines**: `llms.txt`, `agents.md`, `sitemap.md`, `index.md`, a no-JavaScript copy at `/for-llms/`, and the `>_ For machines` pill at the bottom left. `vercel.json` (and `vite.config.js` on the dev server) answers `Accept: text/markdown` with `index.md` and marks every page noindex.

## What is where

| Path | What it holds |
|---|---|
| `index.html` | The chooser |
| `a/index.html`, `a/a.css`, `a/main.js` | Proposal A: every section and its words, its fonts (Roboto Flex and Noto Serif Display), colours and motion |
| `b/b.css`, `b/main.js` | Proposal B: fonts (EB Garamond and Inter Tight), colours and motion |
| `scripts/b-page.template.html`, `scripts/b-page.py` | Proposal B's page. Edit the template, then run `python3 scripts/b-page.py` to write `b/index.html`: it turns each `{{img name \| sizes \| alt}}` into an image with every width in `public/media/img` and its real size |
| `src/shared/` | Code both proposals use: smooth scroll and anchor links (`common.js`), the theme switch (`theme.js`), the music (`sound.js`), base styles (`base.css`) |
| `content/` | The facts and words the For machines files are written from |
| `scripts/llm-layer.mjs` | Writes the For machines files into `public/` (runs on `dev` and `build`) |
| `scripts/favicon.py` | Draws the favicon and touch icon from their mark |
| `public/media/img/` | Their own photos and renders as WebP in a few widths; `sizes.json` holds each one's full size |
| `public/media/icons/` | Their project icons (used in proposal A's selected work) |

## Built with

Vite, GSAP 3 (ScrollTrigger, SplitText, DrawSVG) and Lenis. No framework.
