# Low Water

[Play on Cloudflare Pages](https://low-water.pages.dev/)

A first-person radio drama in the ruins of Morrow Quay. The flood has left a freighter high up on the elevated railway. Someone on the far side of the sea wall is trying to reach you.

Start at the Last Stop Diner. Find the portable radio on the counter, tune until the tones agree, then let the voice come through. The field map lists the other signals. You can keep walking after the last call.

The story extends beyond the rescue. Finish the floatplane's post round, screen a lost film at the Orpheum, or take a ride above Mercy Pier. Look in Wexler Photo for a roll of impossible exposures. Take the suspension bridge west to the listening gallery at Echo Rock and find out what was on tape 08.

## Playing

Use a browser with WebGL 2 and hardware acceleration. The first visit downloads the harbour and its light maps. Headphones help localize signals. The Settings menu has captions, a motion toggle, a lightning toggle and five weather conditions. For a slower GPU, choose Performance and turn off reflections and ray-traced fire shadows.

| Action | Keyboard and mouse |
| --- | --- |
| Walk, run, jump, crouch | WASD, Shift, Space, C |
| Look | Mouse, drag or arrow keys |
| Use, read, tune | E |
| Tune the receiver | A/D, left/right arrows, wheel or drag |
| Flashlight and bounced light | F and G |
| Bearing and field map | R and M or Tab |
| Binoculars | V or hold the right mouse button |
| Change magnification | Wheel or −/+ |
| Raise or lower camera | P |
| Change aperture or film | Q or T |
| Take a photograph | Click, E or Space |
| View, download or delete photographs | O |
| Play low, middle, high notes on tape 08 | A/S/D or 1/2/3 |
| Replay tape, leave tape | R, E |
| Pause or back | Esc |

On a touchscreen, move with the left thumb, push to the rim to run, and drag on the right to look. Tap the hand or a prompt to use an object. The map can plot a route to a place or a signal. If you lose your bearings, pause and choose **Return to street**.

Settings and the latest checkpoint live in local storage. The photo album uses IndexedDB and survives starting a new journey. Download pictures to keep a copy outside the browser. Clearing site data removes the save and photographs.

## Run locally

Use a current Node.js release, Git, rustup and access to [expo/exact3](https://github.com/expo/exact3). The Rust toolchain and WASM target are in `rust-toolchain.toml`. The development command fetches the engine commit in `exact3.rev` into `.work/exact3`, builds the game and computes the walkable floors before starting Vite.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173/ and choose Begin. Runtime textures, baked lighting, models, fonts, music and voices are included. You do not need to regenerate art to play.

```sh
npm test
npm run build
node tools/walk.mjs
node tools/check-world.mjs
node tools/check-save.mjs
```

`npm test` runs the Rust tests. `npm run build` emits a static site in `dist/` including the WASM runtime, the survey and individually retriable lighting chunks. After editing Rust use `npm run wasm`. After changing floors, walls or props rerun `npm run survey`. To update Exact3, fetch and review the new revision in its isolated checkout, update `exact3.rev`, then rebuild and rerun the tests. The checkout guard stops if the two revisions disagree.

For the browser checks, install Playwright Chromium with `npx playwright install chromium`. Keep the development server running in another terminal.

```sh
node tools/play.mjs
node tools/menu.mjs
node tools/check-camera.mjs
node tools/check-listening.mjs
node tools/check-flame.mjs
node tools/check-incidence.mjs
node tools/check-fire-paths.mjs
node tools/check-convection.mjs
```

`play.mjs` steers through the full rescue using keyboard, mouse and tuning input. The read-only steering feedback is a development feature. The menu, listening and camera tests also work with `BASE=https://low-water.pages.dev/`. Use `ALL=1 node tools/check-guide.mjs` for the long, all-pairs compass test, and repeat with `WALK=1` for walking speed.

## How it works

- `game/src` uses Expo Exact3's simulation, math, spatial queries, collision, kinematic controller and lighting. It runs at 60 fixed steps per second. `app/simulation.js` exchanges controls and snapshots with WASM.
- `world/` builds the town, terrain and interiors. The walk survey keeps multiple floors in each column. The live compass can lead you up a stairway onto a deck above the original path.
- `app/view.js` and `app/shaders/` use Three.js and custom WebGL 2 passes. Level selection accounts for magnification. Surface relief, moving vegetation, light probes, wet surfaces, reflections, occlusion, sea displacement and temporal sampling share the same scene.
- Static indirect lighting was path traced offline over the architecture and scan geometry. Five diffuse bounces feed 1,352,490 surface texels and 727,552 directional probes. There are 210 local shadow captures. `public/light/bake.json` records the bake parameters.
- Fire runs as a three-dimensional gas simulation. A GPU reduction reads the hot region to place the moving light. On supported settings, software rays intersect a hierarchy of nearby triangles for its shadows. Viewing and reflection passes reuse sampled intersection planes. Captures can trace the direct segment per fragment. This uses WebGL 2 shaders and requires no hardware ray-tracing API.
- To regenerate static lighting after a geometry change, build WASM, install Clang with C++20 and create a `.work/py` virtualenv with NumPy and Pillow. Run `node tools/bake.mjs 768 256 7 5`, `node tools/check-pools.mjs` and `.work/py/bin/python tools/check-bounce.py`. With the development server up, `node tools/reflections.mjs 512` captures the reflection field. These are offline authoring steps.

## Sources

See [credits](public/credits.txt) and [licences](public/licenses/) for the Poly Haven scans and skies, OpenGameArt field recordings, typefaces, Kokoro voices and runtime libraries. All transmissions, characters, place names and the story are fictional.
