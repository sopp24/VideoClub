# Midnight Video

An immersive, first-person VHS store experience rebuilt in Three.js, inspired by [Midnight Video by Cuchillo](https://midnightvideo.cuchillo.rocks/).

## Run locally

Serve the repository as a static site (for example with the VS Code Live Server extension) or publish it with GitHub Pages. The app loads Three.js, its post-processing modules and the display font from jsDelivr, so an internet connection is required.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Enter / resume | Click the scene or STOP control | Tap the scene or STOP control |
| Look | Mouse | Drag on the scene |
| Walk | W / A / S / D or arrow keys | Direction pad |
| Run | Shift | — |
| Jump | Space | — |
| Crouch | C / Ctrl | — |
| Inspect / take a tape | Click a focused cassette or E | Inspect button |
| Flashlight | F / HUD button | HUD button |
| Survival mode | V / HUD button | HUD button |
| Pause / release camera | Esc / STOP control | STOP control |

A VR entry button appears when the browser supports WebXR immersive VR.

## Implemented

- Original-style entry HUD with STOP, INFORMATION, session timer and control legend.
- 3D metallic MIDNIGHT / VIDEO title in the aisle, fluorescent lighting, neon signage and a streamed corridor.
- Dense VHS shelves, illustrated front covers, spine labels and genre / A–Z shelf groupings.
- Tape inspection overlay with the reference layout: tape code, last-rented date, year, runtime, genre, director, cast and lists.
- The reference-visible Terminator 2 record, including its TZH-BSN tape code and the 04 JAN 2021 rental date.
- 38 individually textured anomaly tapes in Survival Mode.
- Three.js post-processing: bloom, depth of field, fog, barrel distortion, chromatic separation, ghosting, scanlines, grain and VHS tracking noise.
- Desktop pointer-lock controls, touch controls and a WebXR entry point.

## Catalogue and source-data limitation

The original experience draws from a personal Letterboxd export and TMDB metadata. That personal export is not included in the public reference site, so this repository uses a small illustrative catalogue instead of pretending to reproduce the original thousands of records. Fields not verifiable from the reference are marked as unavailable rather than filled with invented rental history or list memberships.

The Terminator 2 cover is loaded from a public VHS sleeve scan hosted by videotapes.io. Artwork remains the property of its respective rights holders.

The films are represented as empty rental cases: this experience does not stream, rent, download or sell films.
