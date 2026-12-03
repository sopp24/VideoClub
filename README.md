# Midnight Records

A first-person, browser-based Three.js record shop inspired by the uploaded photographs of Zaharias Records and the Sketchfab “record store” reference by okotaru.

The previous video-rental environment has been replaced with a vinyl shop: pale blue weathered plaster, a blue ceiling, long fluorescent fittings, glass storefront glazing, timber wall ledges, framed gold records, poster sleeves, patterned tile flooring, blue steel bin frames and deep cream-coloured record crates with handwritten divider tabs.

## Run locally

Serve the repository as a static site (for example with the VS Code Live Server extension), or publish it with GitHub Pages. Three.js 0.187 and its 3D rendering addons are loaded from jsDelivr, so an internet connection is required.

## Controls

| Action | Desktop | Touch | WebXR |
| --- | --- | --- | --- |
| Enter the shop | Click OPEN or the scene | Tap OPEN or the scene | Enter VR from Information |
| Look | Mouse | Drag on the scene | Head tracking |
| Walk | W / A / S / D | Direction pad | Left thumbstick |
| Move faster | Shift | FAST WALK | — |
| Select a record | Centre the jacket and click / press E | BROWSE | Controller select |
| Thumb through a bin | Scroll over a targeted rack | FLIP arrows while a record is targeted | — |
| Search the catalogue | F or FIND A RECORD | FIND A RECORD | — |
| Change genre | Q or click the genre label | Genre label | — |
| Change letter range | Z or click the alphabet label | Alphabet label | — |
| Remove / return the vinyl disc | REMOVE VINYL / RETURN VINYL | REMOVE VINYL / RETURN VINYL | — |
| Flip the record sleeve | R or FLIP RECORD (disc seated) | FLIP RECORD (disc seated) | — |
| Rare pressing hunt | V or Information panel | RARE FINDS | V / Information panel |
| Pause | Esc | PAUSE | End the VR session |

On desktop, the pointer is captured so the mouse can look around. Press Esc to release it and pause; select Back Inside to resume. The LP timer starts when the shop is entered and pauses while the pause screen is active. A small crosshair stays fixed at the centre of the screen while browsing; it expands and changes to a warm gold tone when a record is targeted. Two first-person hands with navy sleeves reach towards a focused jacket. Scroll over the targeted rack to thumb through its sleeves; on touch devices, previous/next flip arrows appear when a jacket is targeted. Click, E or BROWSE takes the selected record into the detail view. FIND A RECORD / F opens catalogue search with eight style filters and title/artist/year sorting. Each detail page also offers up to three similar albums. On touch devices, the movement pad uses captured pointer holds, releases safely even when a finger lifts outside a control, and keeps its buttons clear of the device safe area.

## Recreated systems

- **Store shell:** pale blue weathered plaster, blue painted ceiling, long fluorescent ceiling fittings, a patterned tile floor, a mullioned rear window and air-conditioning unit. A subtle satin finish on the tiles and clearer, more transmissive glass strengthen the material response without adding a post-processing pass.
- **Lighting:** the soft directional key light keeps its original warm angle but recentres its shadow camera on the active aisle as the player advances. Shadow maps are refreshed only when the streamed section changes, preserving the quality/performance balance.
- **Wall displays:** album sleeves on timber picture ledges, framed gold-record awards, printed notices and a right-hand glass storefront divided by dark blue mullions. Wall-jacket art is instanced by album so repeating covers retain their textures and orientation without a draw submission for each sleeve.
- **Record bins:** cream-coloured deep crates, blue steel rack legs and cross rails, timber top rails, hand-lettered alphabetical dividers and album jackets presented upright for browsing. Axis-aligned collision volumes prevent walking through the furniture while preserving a clear central aisle.
- **Central browsing tables:** occasional low record islands with the same cream/blue-steel construction to make the shop feel dense rather than like a corridor.
- **Entrance browse crates:** two front-facing, collision-aware record displays with six clearly visible album sleeves, placed in the first streamed segment directly ahead of the spawn point.
- **Fallback safety:** the 2D preview is now triggered by real WebGL context loss, startup exceptions or a sustained zero-draw-call condition only. It no longer reads pixels from the non-preserved default framebuffer, which could falsely classify a working 3D scene as blank.
- **Album catalogue:** 48 curated MusicBrainz release groups, balanced across eight display racks. Metadata includes stable release-group IDs, artist credit, earliest release year and community tags. Pressing-specific label and track-list details remain blank unless verified by a release record.
- **Jackets and vinyl:** official Cover Art Archive front covers are loaded into the existing per-album texture slots (46 of 48 records currently have an image). A generated house sleeve clearly marked "COVER ART NOT AVAILABLE" is retained for missing scans and as a network-failure fallback. Covers load progressively with a small concurrency cap; one texture object is updated in place so rack instances, wall displays, entrance crates and the close-up model all switch together. Selected jackets slide out, grow into the foreground and reveal a black grooved vinyl disc with a transparent spindle aperture; the reverse side displays verified track information when available. REMOVE VINYL moves the existing disc mesh fully clear of the sleeve with a shallow tilt; both hands settle onto opposite points of the outer rim, with the left hand supporting and the right hand controlling the lift. The time-based motion watchdogs complete an interrupted view-model gesture safely if a browser throttles rendering. RETURN VINYL guides it back into the jacket before sleeve flipping is re-enabled. This uses the existing mesh and material, adding no geometry, textures or draw calls.
- **Physical genre racks:** eight dedicated rack types are mapped directly from each album's rackId: rock, hip-hop, R&B, jazz, electronic, pop, reggae and soundtracks. The two sides of the aisle display two different genres per section; all eight appear over four consecutive sections, then repeat along the endless aisle. Each crate shows up to six unique, alphabetically ordered albums, with a matching end-cap sign and same-genre wall sleeves.
- **Browse controls:** working genre and alphabetical-range selectors plus catalogue search by title, artist, year and community tags, eight rack filters, four sort modes and live result counts. The default section is ROCK / ALT · A–B.
- **First-person hands and tactile bin browsing:** two low-poly hands with matching navy sleeves are attached to the camera as a light view model. They remain low in the frame, reach towards focused jackets and make a short thumb-through gesture when browsing adjacent records. While walking, the free arms alternate subtly; a held jacket follows acceleration and turns with a few millimetres of damped wrist lag so the two hands remain attached to the same object. Mouse-wheel scrolling browses sleeves in the same physical crate; touch devices show previous/next controls only while a record is targeted. Selecting a sleeve preserves the existing close-up and cover-flip interaction.
- **Related-record discovery:** each album detail view offers up to three suggestions, prioritising shared MusicBrainz style tags and the same physical rack.
- **Rare pressing hunt:** 38 hidden, separately textured rare-pressing markers with a discovery counter.
- **WebXR:** headset orientation, thumbstick locomotion and controller selection.
- **PBR materials:** shared procedural normal/roughness maps plus asynchronously loaded, GPU-shared 1K/2K photo-scanned diffuse, normal and roughness maps from Poly Haven for weathered plaster, fine-grained wood, painted blue metal and blue floor tiles. The CC0 Poly Haven indoor HDRI supplies image-based reflections, with a local RoomEnvironment fallback. If an asset request fails, the procedural maps remain active.
- **Stable high-quality rendering:** direct Three.js PBR rendering with ACES tone mapping, native WebGL antialiasing, a Poly Haven HDR environment, balanced real-time lighting and cached directional soft shadows up to 2K. Nearby lighting and shadow casters are calculated relative to the moving player, so streamed areas remain illuminated as the player travels. Adaptive render scale uses frame-time hysteresis, preserving native detail on fast GPUs while reducing pixel cost on slower hardware. Photo-scanned maps load at 1K to keep GPU memory predictable while 512px album jackets remain full resolution.
- **Close-up detail pass:** bevelled crate edges, metallic fasteners, rubber feet, layered steel brackets, printed paper sleeves with matte physical response, upgraded fluorescent housings and diffuser tubes. Repeated box/plane/cylinder geometry, aisle materials and alphabetical dividers are shared; static opaque meshes are consolidated per segment and material, and wall-jacket art is instanced per album to reduce draw calls. All 15 streamed segments retain both wall-display rows. Transparent panes, lights and interactive records remain separate.
- **Clear rendering:** no VHS/CRT shader, scanlines, chromatic distortion, bloom or depth-of-field blur. Native antialiasing and direct tone-mapped output keep colors and contrast stable.
- **Automated browser checks:** a Playwright/Chromium workflow validates scene startup, live render calls, collision queries, desktop movement, grounded camera height, jump apex and landing, directional shadow tracking, keyboard genre/letter selectors, the live 48-album browse counter, first-person hand visibility, desktop wheel and touch flip browsing, eight-rack catalogue search, related-record suggestions, contextual targeting, visible-dialog focus trapping and restoration, shortcut isolation while dialogs are active, reduced-motion behaviour (including instant record flipping and disc extraction), edge-gripped vinyl removal/reseating, record details, repeated texture cleanup, mobile multi-touch, blur recovery, rare-find and pause/resume controls, degraded external-asset fallback, and WebGL resource telemetry. Desktop locomotion is tested independently of OS pointer capture because headless Chromium does not implement every interactive pointer-lock condition.
- **Background-tab lifecycle:** rendering is suspended while the page is hidden, held inputs are released to prevent stuck movement, and the session timer resumes only when it was actively running before the tab was hidden. WebXR presentation is left untouched. A restored WebGL context refreshes its directional shadow map before rendering resumes.
- **Accessible interactions:** the store canvas is keyboard-focusable and has descriptive instructions; the live catalogue count and contextual crosshair identify the targeted album and artist, with an additional screen-reader announcement. Modal panels focus their first visible control, contain Tab navigation, and restore focus to their trigger when closed. Hidden, non-operable controls are removed rather than left in the keyboard focus order. Gameplay shortcuts are suspended while a dialog is open, and held movement is released on opening, pause, blur or tab hiding. The selected-record animation and cover flip respect the operating system's reduced-motion preference.
- **Progressive typography:** the local application stylesheet renders before the optional Google Fonts stylesheet, which loads asynchronously. The system font stack remains available immediately and if the font provider is unreachable.

## Design references and limitations

The scene is custom-built in Three.js using the supplied record-shop photographs as the primary design reference. The Sketchfab model is linked as an additional mood reference: [Record Store by okotaru](https://sketchfab.com/3d-models/record-store-df266f8e514f4d8a91ba73284cf18f68). The model itself is not imported into the project; the 3D shop geometry is reconstructed locally so the bins, navigation and record interaction remain editable and integrated with the app. Photo-scanned surface assets are loaded from Poly Haven: [Plastered Wall](https://polyhaven.com/a/plastered_wall), [Fine Grained Wood](https://polyhaven.com/a/fine_grained_wood), [Blue Metal Plate](https://polyhaven.com/a/blue_metal_plate) and [Blue Floor Tiles 01](https://polyhaven.com/a/blue_floor_tiles_01); all four pages identify the materials as CC0.

The eight physical sections each contain six distinct catalogue albums. A four-section sequence places Rock and Hip-Hop first, then R&B and Jazz, Electronic and Pop, and finally Reggae and Soundtracks; the same eight-section order loops through the endless shop. Each section is signed at the front of the rack, and its wall-sleeve displays sample albums from the same genre. The 48 album entries are a curated MusicBrainz release-group catalogue, not a live stock database. Forty-six currently have Cover Art Archive front-cover references; two show an explicitly labelled house placeholder. Image availability does not grant a reuse licence: copyright remains with the respective rightsholders, and commercial use requires separate rights review. The runtime reads a local static JSON snapshot and progressively loads cover thumbnails from Cover Art Archive; it does not query MusicBrainz while the player explores. Pressing formats, labels and track lists are not inferred when the release-group data does not supply them. The store architecture and props remain a lightweight custom WebGL reconstruction, not a production AAA asset pack. The experience does not include licensed audio playback, pricing, checkout or real inventory data.

- **Ambient atmosphere:** a sparse field of soft procedural dust motes adds subtle motion to the aisle in one WebGL points batch. The field is lighter on touch devices, follows the streamed aisle, uses no external asset, and is omitted entirely when `prefers-reduced-motion` is active. Browser smoke tests verify the desktop animation and reduced-motion opt-out.


## Real vinyl catalogue foundation

The catalogue migration is staged: the current 48-record scene remains intact while a MusicBrainz/Cover Art Archive data model and rack taxonomy are established. See [`data/README.md`](data/README.md), [`data/catalog.schema.json`](data/catalog.schema.json), and [`data/genre-racks.json`](data/genre-racks.json). The browser regression now reads the contextual prompt in the same browser task as its synthetic target, avoiding a frame-timing race.


## Real vinyl catalogue pipeline

The sourced catalogue uses MusicBrainz release-group MBIDs and Cover Art Archive front-cover metadata. Run `node scripts/sync-catalog.mjs --per-rack 6` to rebuild `data/catalog.json`; GitHub Actions also syncs it when the seed or pipeline changes. The browser maps the eight physical rack IDs to seven top-level browse filters (R&B and jazz share one filter), preserves all community genre tags, builds two genre-specific crates in each aisle section, and loads cover textures progressively with a concurrency cap. Missing covers stay explicitly marked as missing. Metadata and artwork sources, non-commercial API limits, image rights notes and the static-runtime architecture are documented in [`data/README.md`](data/README.md).


## Catalogue discovery and hands-on browsing

Press **FIND A RECORD** or **F** to search the sourced 48-album catalogue by title, artist, year or MusicBrainz community tags. Filter by one of the eight physical rack families and sort by album, artist or year. Selecting a result opens the nearest displayed copy in the 3D aisle. Album details also suggest up to three related records based on shared style tags and the physical rack.

While walking, a pair of first-person hands remains low in view. Aim at a jacket to reach towards it. On desktop, use the mouse wheel while a record is targeted to thumb through other sleeves in that same bin; on touch, the two FLIP arrows appear while a jacket is targeted. Each browsing step now uses a short right-hand index-finger/thumb pinch-and-flick to separate the next paper sleeve, while the left hand stays comparatively steady as a support. Picking a title takes that exact copy into the existing detail view; both hands close around the full-scale jacket during inspection. Reduced-motion mode preserves the same rack state transitions without playing the hand-flick animation. The hand view model is hidden in WebXR, where headset/controller input remains in charge.


## Phase 6 — performance and interaction hardening

The desktop renderer now starts at a more measured pixel ratio and raises detail only when measured frame time permits. Its adaptive ceiling is slightly lower to avoid spending GPU budget before the scene has stabilised. PBR and album-cover anisotropy are capped at 8x / 4x on desktop and 2x on touch hardware; this keeps angled textures readable without forcing the highest filtering level on every device.

Catalogue result cards no longer translate on hover, so their hit areas remain stationary during pointer targeting. Related albums are real buttons with native keyboard behaviour rather than links with a simulated button role. Browser coverage enforces a GPU-resource envelope, checks the desktop selection path and verifies catalogue search and dismissal on touch devices.


## Physical browsing and hand-held record interaction

The eight genre families now have distinct R&B / Soul and Jazz / Blues controls. Each six-record crate uses five alphabetical divider tabs generated from the actual title order in that crate, rather than generic letter ranges.

The first-person hands are articulated with separate finger joints, thumb joints, fingernails, wrist cuffs and palms. Aiming at a sleeve eases it forward slightly; scrolling/thumb arrows physically nudge the current and adjacent sleeves in the rack. Picking a title hides that exact instanced copy from its original slot while a full-size held sleeve moves into the player's hands. The hands close around the jacket during inspection. Returning the record animates it to its original rack position before restoring the original instanced copy. Reduced-motion mode skips the movement while preserving the same slot/held state transitions.

The catalogue remains a curated sample of 48 sourced release groups across eight genre families. The repeating physical displays represent repeated browse copies in the store, not 186 unique album releases or live inventory.


### Low draw-call articulated hands

The first-person hand model keeps a separate articulated transform chain for each of four fingers and the opposing thumb. Bone segments, nails and knuckles are rendered as five instanced batches per hand, while the forearm, cuff, palm and wrist seam remain distinct. This keeps the physical finger pose while avoiding dozens of independent draw calls when the hands enter view.


## Phase 2 — true-scale LP stock and physical handling

The physical crate stock uses a 315 mm square 12-inch jacket with a 7 mm body. Each six-release genre family contains two independently grabbable copies of each album, arranged in two alphabetic runs so every copy has its own addressable slot. The 4.34 m crate uses a 347 mm pitch, lowered timber walls and visible jacket tops. The 48 unique catalogue releases remain unchanged; repeated sleeves represent physical store stock.

The inspection object uses the same true-scale jacket and a separate 296 mm vinyl disc partly visible from its sleeve. First-person hands follow the world-space position of the focused copy and now use asymmetric contact points: the left palm supports the lower edge while the right hand pinches the side. The support fingers curl farther under the jacket instead of mirroring the pinching hand. A slow grip correction is limited to 2 mm and is disabled in reduced-motion mode. The pickup path lifts the sleeve clear of neighbouring jackets with a short 68 mm arc and a small lateral clearance; the return path uses a shallower 34 mm arc to lower it into the exact original slot before restoring the instanced copy. Smoothstep timing gives both paths a soft start and stop. Opaque hand materials use depth testing so the LP can naturally occlude fingers behind it. The return lifecycle records the exact aisle, rack and slot restored. These refinements add no geometry or draw calls. Reduced-motion mode skips the arcs and grip correction while preserving the same slot/held state transitions.


## Phase 3A — cover loading safety

Remote cover requests remain progressive and concurrency-limited (two on touch devices, three on desktop). Each request now has a bounded timeout: 18 seconds on touch devices and 14 seconds on desktop. A request can settle only once, so a late success after timeout is disposed rather than replacing a fallback unexpectedly or decrementing counters twice. Failed and timed-out requests retain their generated cover art, release their queue slot, and allow the remaining catalogue to continue loading. Timeout totals are exposed in the catalogue diagnostics.
