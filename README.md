# Midnight Video

An interactive, browser-based VHS store reconstruction inspired by [Midnight Video by Cuchillo](https://midnightvideo.cuchillo.rocks/).

## Run locally

Serve the repository as a static site (for example with the VS Code Live Server extension), or publish it with GitHub Pages. Three.js 0.170 and its post-processing modules are loaded from jsDelivr. The 3D logo font and public VHS sleeve scan are also external assets, so an internet connection is required.

## Visual structure

- A transparent entry layer keeps the real-time store visible behind the STOP / INFORMATION / SP header, live timer, control legend and open-hours line.
- The 3D aisle is viewed from its centre, toward the distant MIDNIGHT VIDEO sign. Pegboard shelving, four tape rows, overhead display sleeves, aisle signage, fluorescent lighting and dark tiled flooring frame the view.
- Entering the store changes only the overlay: the 3D sign remains visible while the HUD becomes PLAY / THRILLER at top left and SP at top right.
- Selecting a cassette keeps the store in view, presents a floating 3D VHS case just left of centre, and shows its TAPE INFO panel on the right. The panel does not replace the 3D scene.

## Controls

| Action | Desktop | Touch | WebXR |
| --- | --- | --- | --- |
| Start | Click STOP or the scene | Tap STOP or the scene | Enter VR from Information |
| Look | Mouse | Drag on the scene | Head tracking |
| Walk | W / A / S / D | Direction pad | Left thumbstick |
| Run | Shift | RUN | — |
| Jump | Space | JUMP | Controller button |
| Crouch | C | CROUCH | — |
| Take a tape | Centre the tape and click (E also works) | TAKE TAPE | Controller select |
| Flashlight | F | FLASH | Controller button |
| Survival Mode | V or Information panel | Information panel | V / Information panel |
| Pause | Esc | PAUSE | End the VR session |

On desktop, the pointer is captured so mouse movement can look around. Press Esc to release it and pause; select Back Inside to resume. When a tape is open, Esc or PUT TAPE BACK returns it to the shelf.

## Interaction and performance

- Tape selection uses centre-screen raycasting against instanced cassettes.
- The shelf corridor streams as the player walks, keeping the aisle continuous.
- VHS cases are grouped into instanced meshes by artwork, rather than creating a separate draw call for every cassette.
- Survival Mode reveals 38 separately textured anomalies and tracks which ones have been found.
- WebXR uses headset orientation, thumbstick locomotion and controller selection.
- The image treatment combines bloom, depth of field, fog, barrel distortion, chromatic separation, signal ghosting, scanlines, grain and VHS tracking noise.
- Touch controls include look, movement, run, jump, crouch, flashlight, tape inspection and pause.

## Catalogue and archive limits

The original creator describes the source as a personal Letterboxd CSV (viewed films plus watchlist) enriched with TMDB data. Public project material refers to a catalogue of several thousand films. That private CSV is not included with the public site or in this repository, so this reconstruction ships with 69 curated sample films instead of claiming to contain the original personal collection.

The visible Terminator 2 record follows the supplied reference capture: tape code TZH-BSN, last rented 04 JAN 2021, year 1991, runtime 2:17, genre, director, cast, and the two displayed Letterboxd lists. Other sample films use DEMO identifiers; unavailable rental history, personal lists and ratings are labelled as unavailable rather than fabricated. A public VHS sleeve scan is loaded from videotapes.io; artwork remains the property of its respective rights holders.

The cases are empty. This experience is for browsing and film discovery only: it does not stream, rent, download or sell films.
