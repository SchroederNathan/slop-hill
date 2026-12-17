# SLOP HILL

[Play SLOP HILL](https://slop-hill.nathanschroeder.dev/) · [Watch the 30-second trailer](https://slop-hill.nathanschroeder.dev/trailer/) · [Play Low Water](https://low-water.pages.dev/)

A first-person ghost story in Morrow Quay. The water went down twenty years ago. The landlines still work.

**Trouble loading the game?** [Try the alternate launch](https://slop-hill.nathanschroeder.dev/play/). It includes the game script and styles in the page itself. Stay online while the town downloads.

**Returning to a save?** Use the browser and address where you started. Checkpoints, graphics settings and photographs are separate on each site. The alternate launch also works on [slop-hill.pages.dev](https://slop-hill.pages.dev/play/) and [the original site](https://the-bell-below.pages.dev/play/).

## The last shift

The municipal exchange always ran a count after a flood. A clerk called each shelter, wrote down the missing names and rang St. Clair's bell once for each person still out. When all the names were accounted for the line went quiet.

At 04.17 every telephone begins ringing at once. Kit, the night operator, answers one beside the flooded street. A woman on the line remembers two children hiding under a switchboard, tapping a rhythm into the wood. She calls Kit by a name nobody in town has used in twenty years.

The last shelter return has a line scratched out. Follow the calls through the quay to recover the evidence. Bring what you learn to the bell.

## Places and things to do

- Answer the first street phone. Pick up a waterlogged exchange book. Its folded chart and field notes offer directions.
- In the clinic, follow the pressure traces back to a bed that should have been empty. At the Orpheum, advance an evacuation reel one frame at a time. On the West Shore, sort the last train's luggage by its claim checks.
- Bring the missing entry back to the exchange. Climb to the belfry at St. Clair and choose what to put on the record.
- Explore the surrounding coast. Some survivors left evidence where the fog can't reach. Keep a photograph or a handwritten account of what happened.

## In the fog

The things that come up from the water remember the shape of people. Watch their weight shift and listen to their feet. Leave them room or get past them when they stumble. Run and they can hear you. A lit window makes a good place to catch your breath.

Amber marks around the centre dot indicate that Kit can step into a strike. On a touchscreen the fist also lights up. Keep the creature ahead of you and release to strike. Kit can reach a low crawler from a level view. Holding back, jumping or standing at an edge keeps her from stepping forward.

The red line shows health and the pale line shows breath. A shelter lets you recover. You can evade the creatures and finish the investigation without fighting. In **Settings → Encounters**, Story keeps Kit alive, Normal is the default, and Severe makes each encounter more dangerous. You can turn off lightning and head movement independently.

## Controls

Use a browser with WebGL 2 and hardware acceleration. Headphones help with calls and footsteps behind you. Move toward the lit telephone in Exchange Square and press **E**. The book opens with **M**. Choose a destination and use **R** to bring the route back.

| Action | Keyboard and mouse |
| --- | --- |
| Walk, run, crouch, jump | WASD, Shift, C, Space |
| Look around | Mouse, drag or arrow keys |
| Use an object or read a note | E |
| Strike or hold for a heavier strike | Left click or J |
| Guard | Hold right click or K |
| Flashlight, check the watch | F, hold Q |
| Exchange book and map, show route | M or Tab, R |
| Operate instruments, read details, confirm | A/D or wheel, H, E |
| Select a jack at the switchboard | 1–8 |
| Binoculars, camera, zoom | V, P, wheel or −/+ |
| Take a photograph, open the album | Click or Space, O |
| Photo mode | X or Pause → Photo mode |
| Pause, leave an instrument or go back | Esc |

On a touch screen, move with your left thumb, push the stick to its rim to run and drag on the right to look. **Pause → Controls** shows the symbols used on the current device. **Return to shelter** takes you to the last refuge.

The browser saves checkpoints and settings in local storage. The separate photo album uses IndexedDB. Starting again keeps your photographs. Clearing site data removes them. Both games use separate saves.

## Graphics

[Start in Performance mode](https://slop-hill.pages.dev/?quality=performance) if the game struggles to load. This link applies the lighter preset before the first frame and keeps your checkpoint. Your usual graphics settings return on the next visit unless you save changes.

Open **Settings** from the title screen or Pause. The number below the preset is the current render size. The menus and text stay at screen resolution.

- **Balanced** is the desktop default. It keeps nearby creatures detailed and reuses reflections briefly between frames.
- **Performance** is the touch default. It drops real-time reflections, ambient occlusion and ray-traced fire shadows. The volumetric fog, flashlight and rigged creatures remain.
- **High**, **Ultra** and **Native** trade speed for finer detail. Native uses the display pixel density up to the device limit. It can be expensive on a high-density screen.

**Render scale** sets the maximum as a percentage of the preset resolution. **Adaptive resolution** can aim for 30, 45 or 60 fps by reducing the drawing buffer during sustained slowdowns. It raises the resolution again after a steady run. The setting has no effect on simulation time. Select **Off** for a fixed resolution. **Show frame rate** displays the measured rate and current render size while exploring. The title screen draws its idle scene at up to 30 fps. Begin or continue the game to measure gameplay.

Use **Advanced graphics** to tune shadows, surface and creature detail, volumetric fog, reflections, ambient occlusion, ray-traced fire shadows, bounced light, temporal anti-aliasing and bloom. Lower reflections or shadows first for a slower GPU. Selecting a preset restores its graphics values and preserves fog density, weather, sound and encounter settings.

In **Advanced graphics → Textures**, choose **Reduced** to use less graphics memory or **Full** for the finest detail. Performance and all touch presets use Reduced by default. Most changes apply immediately. A change of texture size needs a reload. Choose **Save and reload game** during play, then **Continue** to return to your last safe position. If the browser interrupts the graphics device, the game offers a retry in Performance mode.

## Photo mode

Press **X** while exploring or choose **Photo mode** from Pause. On touchscreens, you can also raise the handheld camera and tap the sliders icon. Time and sound stop while you frame a shot.

- **Scene** controls fog, rain and exposure. Fog at 100% follows the original weather. Set it to zero for clear air, or raise it to 250% for a heavy bank. The button below Exposure saves the current fog density for gameplay. The same slider is in Settings.
- **Lens** controls zoom, aperture, focus distance and roll. Drag the scene to reframe. Click or tap a subject to set the focal plane. The left end of the focus slider restores autofocus. Aperture and manual focus need floating-point render targets.
- **Film** controls the film stock, warmth, bloom and grain. Press **G** for thirds, **H** to hide controls and **R** to restore the starting composition. Tap the clean view to bring the controls back.
- **Frame** crops the view to Cinema (20∶9), Wide (16∶9), Classic (4∶3), Square, Portrait (4∶5) or Tall (9∶16). **Screen** keeps the current render resolution. **High** and **Ultra** render the scene again at up to 1,920 and 3,840 pixels on the long edge. They need floating-point render targets, and Ultra requires a compatible desktop. Check the JPEG dimensions before taking the shot. They depend on the aspect ratio.
- Choose **Take photo** or press **Space**. The shutter integrates the scene through the iris and writes a clean JPEG to **Album**. Use **O** to view or download it. Press **Esc** or select the close button to return.

For Ruth Wexler's three exposures, use the handheld camera with **P** at the brass eyes. Photo mode leaves story progress alone.

## Development

This repository started as an independent clone of Low Water at `1c5b984`. The night shift has its own deployment, simulation, cast, recordings, puzzles and endings. The games share their town and the original lighting bake.

Use Node.js, Git, rustup and read access to [expo/exact](https://github.com/expo/exact). The first build fetches the Exact commit in `exact.rev` into `.work/exact`. The checkout is private to this project. The Rust toolchain file selects the compiler and the WebAssembly target.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5174/ in a WebGL 2 browser. All runtime art, lighting, motion controllers, audio and captions are in the repository.

Use `npm run wasm` after Rust changes. Run `npm run survey` when changing walkable floors or obstructions.

### Updating Exact

Run `npm run engine` to fetch or check the pinned revision without compiling. To upgrade, first review any local changes in `.work/exact`. Fetch and inspect the new revision before switching.

```sh
git -C .work/exact fetch --no-tags origin main
git -C .work/exact diff --stat HEAD FETCH_HEAD -- game gpu rust-toolchain.toml
```

After review, update the checkout and the pin together. Each revision gets its own Cargo output directory under `game/target/`.

```sh
git -C .work/exact checkout --detach FETCH_HEAD
git -C .work/exact rev-parse HEAD > exact.rev
npm test
npm run build
node tools/check-save.mjs
```

### Simulation, rendering and animation

- The game runs the Expo Exact simulation in Rust and WebAssembly. Fixed 60 Hz ticks handle the player's body, collision, hearing, pursuit, stamina, guard timing, contact and recovery. A survey of the quay connects stairs, roofs and decks on different floors. The town has 46 patrols and 14 shelters.
- Three.js and custom WebGL 2 shaders draw the world. Indirect light was traced offline for five bounces. The nearest fires use a 3D gas simulation and software ray queries for local shadows. A 64-layer fog volume gathers light from windows, lamps, the flashlight and the projector. Each breath is released from the current pose and drifts in world space.
- The skeletal meshes have four detail levels. Live controllers solve gait, planted feet, reach and recoil. The renderer reprojects the previous skinned position of moving surfaces to reduce ghosting. Reflections and shadow maps choose their own detail levels.
- The camera and hands follow movement between Exact ticks. Pointer movement appears on the next display frame, and the following simulation tick consumes it once. Saving, physics and combat use the simulation pose.
- Only the final colour pass draws to the display canvas. The mirror uses a portion of the main camera's colour and depth buffers before the main draw. It keeps the fogged image for the water and street. Enclosed shops skip the street reflection when every viewing ray misses the exposed pavement. The wet glass copy uses the fog target before the fog pass overwrites it, saving one full-sized HDR texture (63.3 MiB at 3840 × 2160 with 16-bit floating-point channels).
- The six light and rain maps use depth-only framebuffers on supported drivers. If the renderer cannot supply the depth texture handle or WebGL rejects the attachment, they fall back to an additional single-channel colour buffer. The sun and rain maps cull against their own projections, and the fog pass skips cells behind opaque surfaces.
- Town meshes share vertex and index buffers while retaining their own bounding volumes and six detail levels. The builder transfers growing arrays when the browser supports it. After lightmap layout, it shares solid vertices only when all their attributes match bit for bit. Ordinary surfaces and special finishes use different shaders. Shadow cameras draw both surfaces in one range.
- On desktop with Full textures and at least 900,000 pixels, the early depth pass also draws fine opaque details within eight metres at the selected detail level. Zoom adjusts this distance. This lets depth testing discard hidden fragments before shading them.
- The [character library](cast/README.md) describes the Blender files, glTF clips, bone counts and mesh detail. To regenerate the masters, run the four character scripts in `cast/`, then `node tools/record-cast.mjs`. Run `cast/workshop.py`, `cast/dressing.py` and `cast/proof.py` using Blender in background mode, in that order. Finish with `python3 cast/package.py`. The generator uses Python with NumPy, SciPy, scikit-image, fast-simplification and a C++20 compiler. All of these steps are optional for playing.

### Native frame pacing

Native keeps the drawing buffer at the selected display scale. These optimizations also apply to the other presets when they use the same passes.

- **Light and fog.** The loader copies the six bands of baked light into 84 slices of a 3D texture. Hardware interpolation samples each band once. The fog uses the same volume. Folded streetlamp shadow depths occupy unused alpha channels in surface textures, with borders for filtering. Buildings, props and skinned figures share a single uniform buffer for lights and shadow projections.
- **Fire.** The detail pass keeps the three closest emitters in the original tie order. The closest visible shadow volume in range can reuse four ray-traced visibility maps. At high pixel densities this reaches 26 metres at normal zoom. Other active sources and photographic exposures still trace the scene geometry directly. Fire and smoke read the solid scene depth while its framebuffer attachment is temporarily unbound.
- **Characters and scenery.** Reuse unchanged sleeping snapshots and skip the skeleton transform pass for inactive figures. A rig uploads one pose for all cameras and keeps the last visible pose for motion vectors. Static scans retain the original fixed-point vertices and UVs. Only changed instance matrices need to be uploaded.
- **Navigation and menus.** The survey builds a compressed index of the shortest exits towards landmarks. The original survey still works if the index is missing or incomplete. The radio and directions update without forcing layout every frame. The opening gradients fade in the final colour pass over 650 ms, outside the temporal history. Reduced motion skips the transition.

### Verification

    npm test
    npm run build
    node tools/check-texture-pages.mjs
    node tools/check-lamp-depth.mjs
    node tools/check-packed-scans.mjs
    node tools/check-bearings.mjs
    node tools/check-visitor-frames.mjs
    node tools/check-sleeping-rigs.mjs
    node tools/check-save.mjs
    node tools/check-rest.mjs
    node tools/check-register.mjs
    node tools/check-streets.mjs
    WALK=1 LISTEN=1 node tools/check-shift.mjs
    node tools/check-cast.mjs Clerk Creel Toller Kit
    node tools/check-gaits.mjs
    node tools/check-stance.mjs
    node tools/check-ik.mjs
    node tools/check-kit.mjs
    node tools/check-spools.mjs

The register test tries all six investigation orders and all three endings. The streets test follows both legs of every patrol. The shift test uses the same WebAssembly simulation and floor survey as the game.

For browser checks install Playwright Chromium with `npx playwright install chromium` and keep the development server running in a separate terminal.

    LISTEN=1 node tools/play.mjs
    node tools/check-survival.mjs
    node tools/check-attack-input.mjs
    node tools/check-graphics.mjs
    node tools/check-glass.mjs
    node tools/check-surface-ranges.mjs
    node tools/check-district-buffers.mjs
    node tools/check-presentation.mjs
    node tools/check-event-warmup.mjs
    SWITCH_PRESET=1 node tools/check-event-warmup.mjs
    node tools/check-impressions.mjs
    node tools/check-sound-preparation.mjs
    node tools/check-audio-output.mjs
    node tools/check-quiet.mjs
    node tools/check-entry-shade.mjs
    TALL=1 node tools/check-entry-shade.mjs
    node tools/check-tuner.mjs
    node tools/check-probe-volume.mjs
    node tools/check-street-lights.mjs
    node tools/check-incidence.mjs
    node tools/check-flame.mjs
    node tools/check-umbra.mjs
    node tools/check-horizon.mjs
    node tools/check-contact-field.mjs
    LARGE=1 node tools/check-fog-depth.mjs
    LARGE=1 node tools/check-street-mirror.mjs
    node tools/check-depth-targets.mjs
    node tools/check-shadow-casters.mjs
    node tools/check-branch-shadow.mjs
    node tools/check-visibility.mjs
    node tools/check-occlusion.mjs
    node tools/check-early-depth.mjs
    node tools/check-fire-receivers.mjs
    node tools/check-display.mjs
    node tools/check-textures.mjs
    node tools/check-cast-detail.mjs
    node tools/check-field-guide.mjs
    node tools/check-skin-motion.mjs
    node tools/check-shell.mjs
    node tools/check-breath.mjs
    node tools/check-tracks.mjs
    node tools/check-fog.mjs
    node tools/check-reel.mjs
    node tools/check-trailer.mjs chromium
    node tools/check-photo-mode.mjs
    node tools/check-print-area.mjs
    node tools/check-print.mjs
    W=1920 H=1080 QUALITY=balanced node tools/profile-night.mjs
    W=1920 H=1080 QUALITY=eco node tools/profile-night.mjs

The shared browser driver silences live audio at the output and sets test video volume to zero. Decoding, the audio clock, offline mixes, in-game controls and the host volume are unchanged. Use `DRIVER=webkit` or `DRIVER=firefox` for the cross-browser lighting, entry and sound checks.

`check-probe-volume` reads back every byte of the 84 light slices. `check-street-lights` checks the driver’s uniform offsets and live values in the main and reflected scene. With the local triangle stream from `tools/bake.mjs`, run `python3 tools/check-bounce.py` for the independent irradiance comparison. It generates the `check-probes` fixtures and runs the WebGL sampler test.

The browser playthrough builds an instrumented copy in `.work/rehearsal` for steering feedback. Publish only `dist/`. The production build splits lighting and geometry into checked pieces. It also packs the WebP textures into separate downloads for each size. Full keeps the original files. Reduced uses smaller maps made at build time, so the browser only requests the size it needs. The material channels retain their independent values to keep normal maps sharp. `node tools/check-texture-pages.mjs` verifies the images, channels and alpha masks. `node tools/check-asset-pages.mjs` simulates truncated and corrupt downloads in both sizes. After publishing to Pages, run `node tools/pages.mjs` and `node tools/check-release.mjs` to compare each public response with the local build.

### Measuring renderer changes

To check the public build on a high-density desktop, run `node tools/check-native.mjs`. It selects Native through the settings menu, moves and turns, then reloads the saved game. It checks every graphics option, the FPS counter and the actual WebGL drawing buffer on both visits. The default 1,512 × 982 browser viewport at 2× renders 3,024 × 1,964 pixels. Set `W=1920 H=1080 DPR=2` for 4K, `BASE` for a different release URL or `SCRIPT` to check the deployed module filename. The two visits start at different positions, so use the matched routes below for performance comparisons.

To time a complete playthrough, use `W=3024 H=1964 QUALITY=native LISTEN=1 INTERVALS=1 node tools/play.mjs`. With `QUALITY` set, this records consecutive gameplay frames from entry through the ending at a fixed resolution. The summary includes the 95th and 99th percentile intervals, longest gaps, shader links and any unexpected resolution changes. The playthrough also checks continuing after the ending and loading a save. Omit `INTERVALS` to skip the raw list.

Run the dev server on port 5174. The commands below compare two minified renderers with the same local world assets, WebAssembly simulation and dependencies. Select an older revision that uses compatible assets. The example uses the release before the Native performance work. Use `aed06a4` as the first revision to measure the change since the first performance update.

```sh
before=$(node tools/profile-bundle.mjs 98a7d70)
after=$(node tools/profile-bundle.mjs)
for bundle in "$before" "$after"; do
  W=3024 H=1964 QUALITY=native LISTEN=1 INTERVALS=1 BUNDLE="$bundle" node tools/play.mjs
done
for bundle in "$before" "$after" "$after" "$before" "$before" "$after"; do
  W=2560 H=1440 QUALITY=native REALTIME=1 CHECK_WARMUP=1 BUNDLE="$bundle" node tools/profile-night.mjs Traverse
done
```

`Traverse` sprints from the square through the market. It switches on the torch, passes the fires and swings during an encounter. The report includes the actual drawing buffer size, distance, shadow cascade changes and browser frame intervals. Adaptive resolution stays off. Use the same browser and device and run one test at a time. Chromium is the default. Set `DRIVER=webkit` or `DRIVER=firefox` to repeat a profile in another installed Playwright browser.

`REALTIME=1` drives the normal game loop for 14 seconds of game time after 31 warm-up frames. The simulation can take multiple fixed steps on a long frame. The torch and strike follow game time and the frame count can vary. For each build, compare median FPS across its three runs, the 99th percentile interval within each run and the longest gap across all runs. Omit `REALTIME` to run 840 fixed steps for matching images.

```sh
CHECK_WARMUP=1 W=1920 H=1080 QUALITY=native BUNDLE="$after" node tools/profile-night.mjs Traverse
before=$(node tools/profile-bundle.mjs b9f6616)
for bundle in "$before" "$after"; do
  name=$(basename "$bundle" .js)
  W=1920 H=1080 QUALITY=native BUNDLE="$bundle" N=120 BATCH=30 CANVAS="$name-" node tools/profile-night.mjs
done
node tools/check-profile-frames.mjs "$(basename "$before" .js)-" "$(basename "$after" .js)-"
```

The first command checks for shader linking after the title screen. The second measures throughput across eleven scenes, waiting for GPU completion every 30 frames. Batch results can exceed the display refresh rate. Fixed-tick captures clear the opening fade before advancing the simulation. The comparison checks matching PNGs in `.work/shots/` from the same run order. It rejects different dimensions, missing scenes or a change of more than 2 out of 255 in any RGB channel at over 0.1% of a scene’s pixels. Use a baseline with the same ambient occlusion algorithm for this check. The example uses `b9f6616`, which includes the current contact shadow pattern. Run both captures on the same machine with the same driver. The early depth test also compares raw colour and motion before fog, grading and temporal filtering. Keep all profiling bundles in `.work/` and publish only `dist/`.

High and Ultra ambient occlusion trace every drawing-buffer pixel. A 3 × 3 pattern distributes angles and radial offsets over twelve phases. Adjacent pixels share contact shadows only across connected surfaces with similar normals. An unobstructed pair of horizon rays contributes zero, so the shader skips the integral in that case. The next temporal output serves as scratch space while the previous frame stays intact. The lens integration for photographs still traces each ray independently.

The PNG comparison is for changes that should preserve the image. Changing the sampling pattern moves noise between pixels. For that change, `node tools/check-contact-field.mjs` compares both integrators to 32 angular slices on identical depth and lighting buffers in ten scenes before temporal filtering. It checks mean and RMS colour error, large differences and temporal coverage. `node tools/check-horizon.mjs` also tests flat surfaces, depth steps and a one-pixel wire. `node tools/check-presentation.mjs` exercises eight simulated display schedules using the live Exact clock. Set `DRAW=1` to submit each frame to the GPU.

To stress first visits, use a fresh page per bundle. The route starts without a gameplay warm-up. It sprints from the square, cuts between three locations while turning quickly, then puts each creature in close view. These artificial cuts can expose more geometry at once than walking. The report times the Begin handler separately and counts WebGL `bufferData` calls and bytes during play. It also reports the longest single upload and intervals over 50.5 and 100.5 ms. The half-millisecond margin accounts for timestamp rounding. Add `INTERVALS=1` to export every frame interval in route order, in milliseconds.

```sh
before=$(node tools/profile-bundle.mjs 98a7d70)
for bundle in "$before" "$after"; do
  W=2560 H=1440 INTERVALS=1 BUNDLE="$bundle" node tools/profile-arrivals.mjs
done
```

On desktop with Full textures, the game transfers the heavy building, foliage, prop and character geometry to WebGL while loading. It releases the corresponding immutable JavaScript arrays after upload. This spends more graphics memory up front to avoid bursts of transfers during play. Touch and Reduced starts transfer geometry on demand. Full desktop loads also prepare the luggage tags, pressure charts and switchboard labels before compiling their shaders. Their backing canvases are released after upload. Both fire shader variants load even if a saved preference disabled fire shadows. The `SWITCH_PRESET=1` check starts from that preference, selects Native and exercises encounters, weather, instruments and fire sources while counting new shader links.

Workers synthesize sound effects, generate sea spray and unpack the 21 cinema negatives away from the main thread. The cinema worker transfers its buffers and goes idle until the tab is hidden. Tearing down the canvas in the middle of a frame can stall the graphics queue. The page can perform the same work if workers are blocked. Keep peak startup memory separate from the retained heap and GPU allocations.

To measure loading memory, run the following in the same shell. Each command launches a fresh Chromium process and samples the combined JavaScript heap and backing storage until the first gameplay frame. The reported peak depends on garbage collection and the sampling interval. It excludes GPU memory and other browser processes. Set `QUALITY=eco` to repeat with Reduced textures.

```sh
for bundle in "$before" "$after" "$after" "$before"; do
  BUNDLE="$bundle" node tools/profile-loading.mjs
done
```

### Trailer

[Watch in HD](https://slop-hill.pages.dev/trailer/) · [Watch in 4K](https://slop-hill.pages.dev/trailer/?quality=4k) · [Get the 4K master](https://slop-hill.pages.dev/SLOP-HILL-4K.mp4)

The 30-second film follows a call through an empty town. The lights on the phone box and the sound of the bells follow the same clock. The score is wordless, with sixteen optional sound captions in English. Expect lightning, sudden changes in sound and a brief close encounter.

The player waits for a click before requesting the movie. HD streams at 1,920 × 864. Select 4K for the original 3,840 × 1,728 master. It loads in full before playback so a slow connection won't interrupt the film. Press the progress ring or Escape to cancel. Replay and Download 4K reuse the loaded file until you change edition or leave the page.

#### Recording the film

All fourteen shots use the game's locations, materials, weather, lighting and live character rigs. The camera, lighting cues, edit, grade and score are staged for the film. Each of 900 frames uses 48 separate samples across the camera aperture and a 180-degree shutter. The capture advances scene time independently of GPU speed and exports at a constant 30 fps. Gameplay performance depends on the device.

The capture selects the desktop Native preset at full scale with adaptive resolution off. It checks the actual drawing buffer, full textures, volumetrics, reflections, occlusion, shadows, indirect lighting, fire rays and bloom. It records the settings and image hashes next to each lossless RGB take under `.work/slop-hill-30-3840/`.

Run the development server on port 5174 and install Playwright Chromium. Recording requires desktop WebGL 2 with floating-point colour buffers and several GB of temporary storage. Finishing uses FFmpeg with libx264 and libx264rgb, ffprobe and Python 3.11 or later with NumPy, SciPy, SoundFile and Pillow.

```sh
node tools/trailer-shoot.mjs
python3 tools/trailer-score.py
python3 tools/trailer-edit.py site
python3 tools/check-trailer.py
node tools/check-trailer.mjs chromium
```

Use `CONTINUE=1 node tools/trailer-shoot.mjs` to resume a capture with the same settings. Use `node tools/trailer-shoot.mjs ward` to repeat one take. The end frames, lens settings and silent intervals are in `tools/trailer-cut.json`. For a quick draft, set `W=1040` for recording, editing and checking, set `SAMPLES=8` when recording and omit `site` when editing.

The edit writes `exports/SLOP-HILL.mp4`, its optional embedded subtitles and a matching SRT file. The `site` argument also refreshes the web movie, WebVTT, poster and both file hashes. Verification decodes both editions and checks frame uniqueness, timestamps, the two creature appearances, lighting cues, sound levels, the three silences and caption timing.

#### Square trailer

The 1:1 edition uses a separate camera for each of the fourteen shots. `tools/trailer-square.json` sets the field of view and the initial and final camera angles in degrees. The square edit shares the original cut times and sound mix. It keeps the widescreen film and the Pages player intact.

With the same development server running, use the following commands. If the audio and captions are already in `.work/slop-hill-30-mix/`, skip the score step.

```sh
SQUARE=1 CONTINUE=1 node tools/trailer-shoot.mjs
python3 tools/trailer-score.py
SQUARE=1 python3 tools/trailer-edit.py
SQUARE=1 python3 tools/check-trailer.py
```

The square takes live under `.work/slop-hill-square-30-2160/`. Look in `exports/SLOP-HILL-1x1/` for the finished files.

- `SLOP-HILL-1x1-1080.mp4` is the 1,080 × 1,080 upload. Use `SLOP-HILL-1x1-cover.png` for the thumbnail and `trailer.vtt` for optional sound captions.
- `SLOP-HILL-1x1-2160.mp4` is the 2,160 × 2,160 master. It includes a switchable caption track and comes with a matching SRT file.

For a quick draft, set `W=720` alongside `SQUARE=1` when recording, editing and checking. Add `SAMPLES=8` only when recording the draft. The editor saves draft files beside their takes.

#### Releasing to Pages

A fresh checkout builds the HD edition. To include the current 4K master without recording again, put [the release MP4](https://slop-hill.pages.dev/SLOP-HILL-4K.mp4) at `exports/SLOP-HILL.mp4` before running `npm run build`. The build checks both files against `tools/trailer-hashes.json`, splits the original master into 12 MiB assets below the Pages limit and enables the quality selector. The Pages Function serves the start of HD from one file and uses 2 MiB pieces for later seeks. It streams just the requested byte range for either edition.

Both launch pages and all current game assets are static. The main page retries a failed script request once, then switches to `/play/` on the same site. The Function also handles retired script and stylesheet names so older cached pages can recover. Run `node tools/check-entry.mjs` after building to test fresh and interrupted starts, saved state and recovery from an expired entry. Set `DRIVER=webkit` or `DRIVER=firefox` to repeat the checks.

Run `node tools/pages.mjs dry-run` to validate the build and prepare the manifest. After the Pages Direct Upload service accepts the assets, use `node tools/pages.mjs preview` and set `BASE` to the returned URL including the trailing slash. Run the checks below, then publish with `node tools/pages.mjs publish`. Use the same build with `--legacy` to keep the original site current. Repeat the checks on production. The two 4K checks need a build that includes the matching master.

```sh
node tools/check-release.mjs
node tools/check-video-ranges.mjs
node tools/check-seeking.mjs
node tools/check-trailer.mjs chromium
node tools/check-trailer.mjs webkit
node tools/check-trailer.mjs firefox
node tools/check-playback.mjs
NATIVE=1 node tools/check-trailer.mjs chromium
NATIVE=1 node tools/check-playback.mjs
```

The mobile HD test seeks over a 6 Mbps connection with 125 ms of latency. The range check compares bytes at each part boundary and across the full download for both editions. The uninterrupted playback test checks for all 900 frames, dropped frames and buffering on the test machine.

### Two-game preview

For a two-game preview, run both development servers in neighbouring checkouts named `exact-photo-realism` and `exact-photo-realism-horror`. Run `node tools/footage.mjs` then `python3 tools/preview.py` from the horror checkout. The capture uses WebCodecs and offline Web Audio at the same simulation timestamps. The edit requires FFmpeg with libx264, NumPy and Pillow. The video and rig archive go to `exports/` and stay out of the web download.

See [credits](public/credits.txt) and [licences](public/licenses/) for the source scans, fonts, sound and runtime libraries.
