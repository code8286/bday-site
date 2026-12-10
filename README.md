# A year in orbit

A local birthday tribute with an interactive fluid entry, a refractive glass spine, twelve memory boards, and a farewell letter that burns in time with its audio. The site's copy, images, and track assignments are editable in one file.

## Run locally

Use Python 3.10 or newer and a recent browser with Web Audio support. In this directory, install Flask and start the server.

```powershell
python -m pip install -r requirements.txt
python run.py
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000/). Use `python run.py --port 8080` if port 8000 is occupied. The server binds to `127.0.0.1`. Once Flask is installed, the site runs offline, including the bundled Three.js renderer and generated media. Stop the server with `Ctrl+C`.

On this Windows workstation, if the `python` command resolves to a Microsoft Store alias, use the installed interpreter directly.

```powershell
$python = Join-Path $env:USERPROFILE '.local/bin/python3.15.exe'
& $python -m pip install -r requirements.txt
& $python run.py
```

## Deploy on Vercel

Use Node.js 22 or newer. From this folder, `node scripts/build-vercel.mjs` builds the site into `dist/`. The build creates an HTML entry for every page and copies the photo and audio files referenced in `content-config.js`.

With your Vercel CLI session signed in, run these commands from this folder.

```powershell
npx vercel link
node scripts/build-vercel.mjs --prebuilt
npx vercel deploy --prebuilt --prod
```

For a preview deployment, omit `--prod` from the deploy command. The prebuilt package includes routing for extensionless URLs such as `/spine`, `/month/december-2025`, and `/farewell`. Vercel builds from source use the equivalent settings in `vercel.json`. Rebuild and redeploy after updating the site's media or copy.

## Explore

Hold **Begin Exploring** for three full seconds using a mouse, touch, Space, or Enter. Scroll or swipe to follow the spiral through the glass spine. The arrow keys step through the months. Hover over a bud or reach its button with Tab to see it bloom. Click or tap it to open the memory, then choose **Return to Spine** to resume at the same position. **Take me back** appears at the very end of the spine.

Scroll through the farewell to unroll the letter. Leave a little room before the end to read it. The farewell track loops on arrival and restarts when you reach the bottom so the burn follows one full pass. The song keeps looping on the black screen while the farewell stays open. Browser Back returns to the previous view and its track. The sound toggle applies throughout the visit. The browser can require a gesture before playing audible media.

## Replace the content

Edit [`static/js/content-config.js`](static/js/content-config.js). Store your media in `pics/` or `static/media/` and use URLs relative to the server root.

- Edit `entry`, `hub`, `copy`, and `labels` for the headings, body copy, and interface text. Set `title` and `description` for the browser tab and page metadata. Use `<br>` for an intentional heading line break.
- Each month has a stable `slug`, a visible `label`, a board `heading` and `intro`, a `notes` array, a `photos` array, and an `audio` path. Keep the months in chronological order. The first three photos and first two notes form the collage. Additional items flow below it.
- The supplied photos are served from `pics/` and assigned by their export filenames. Edit `photoGroups` in the content file to move photos between months. Set a new photo’s `src` to a local URL such as `/photos/march-picnic.jpg`. Add descriptive `alt` text and an optional `caption`. Leave `src` empty to use the artwork selected by `placeholder`.
- Set `audio.entry`, `audio.hub`, and the `audio` field on each month to local media URLs. The supplied MP3s are in `audio/` and served as `/audio/Filename.mp3`. Tracks loop and crossfade over one second between views. Blank or unloadable paths select a synthesized track.
- Edit `finale.letter` as an array with one string per paragraph. Set `copy.signature` for the sign-off and `finale.audio` for the farewell track. The burn uses the track’s reported `currentTime / duration` up to its first loop rollover. Visible timing follows the browser’s frame rate. A blank path or a clip without a usable duration falls back to an eight-second synthesized recording. If the browser blocks playback, the burn waits for audio.

The app has a keyboard-accessible month list when WebGL is unavailable. With reduced motion enabled, the journey keeps the same controls and timing while suppressing the decorative camera movement and fire particles.

The tribute uses Classy Brune for headings and Sail for body text. Both fonts are served locally from `static/fonts/`. The included Classy Brune release is for personal use. Sail is distributed under the SIL Open Font License. [Classy Brune](https://www.1001fonts.com/classy-brune-font.html) · [Sail](https://github.com/google/fonts/tree/main/ofl/sail)

```text
run.py                        Local Flask routes and startup
requirements.txt              Python dependency
audio/                        Supplied local MP3s
pics/                         Supplied local JPEGs
templates/index.html           Persistent single-page shell
static/css/site.css             Layout, materials, and motion styles
static/css/finale.css           Paper texture, cylinder and fire compositing
static/fonts/                   Local Classy Brune and Sail fonts and licenses
static/js/content-config.js     Editable copy and media paths
static/js/app.js                View state, navigation, and input
static/js/graphics.js           Fluid shader and rendering coordination
static/js/glass.js              Three.js glass spine
static/js/floral-spine.js       Vertebrae, ribs and blooming flowers
static/js/board.js              Collages and procedural artwork
static/js/audio.js              Synthesis, crossfades, and media clock
static/js/finale.js             Parchment reveal and fire animation
static/js/ember-fire.js         Flames, smoke and glowing embers
static/media/parchment-grain.png  Local ImageGen paper texture
static/vendor/                 Bundled Three.js and its MIT license
```

## Paper texture

The [parchment texture](static/media/parchment-grain.png) was generated with the built-in ImageGen tool using this prompt.

> Photorealistic top-down material texture for a website's animated parchment. Warm honey-tan handmade paper fills the entire portrait frame edge to edge. Fine interwoven paper fibers, irregular soft wrinkles, subtle horizontal set creases from being rolled, gentle variation in warmth and thickness. Diffuse studio lighting and enough even, pale space for dark type to remain legible. Warm tan and muted ochre. No writing, markings, objects, background, borders, burn marks, flame, or cast shadows.
