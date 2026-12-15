# The Bell Below

A first-person ghost story in Morrow Quay. The water went down twenty years ago. The landlines still work.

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

## Development

This repository started as an independent clone of Low Water at `1c5b984`. The city shares a history and an Exact3 simulation with its predecessor. This game has its own deployment, save files, photo database and story.

```sh
npm ci
npm run dev
```

Start with Node.js, Git, rustup and access to expo/exact3. The engine checkout in `.work/exact3` follows `exact3.rev`. Rust's WebAssembly target comes from `rust-toolchain.toml`. Open http://127.0.0.1:5174/ in a WebGL 2 browser. `npm test` runs the Rust tests. `npm run build` generates a static site in `dist/`.

See [credits](public/credits.txt) and [licences](public/licenses/) for the source scans, fonts, sound and runtime libraries.
