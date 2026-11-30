# Midnight Video

A first-person browser reconstruction inspired by [Cuchillo Midnight Video](https://midnightvideo.cuchillo.rocks/). The experience is a Three.js/WebGL VHS shop: walk the aisles, browse a section, pull a case from the shelf, turn it over, and inspect its information.

## Run locally

Serve the repository as a static site (for example with the VS Code Live Server extension), or publish it with GitHub Pages. The application loads Three.js 0.170 and its post-processing modules from jsDelivr. The pixel font, 3D logo font and selected public poster artwork are external assets, so an internet connection is required. If a poster host is unavailable, the shelf and case use a generated sleeve instead.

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
| Change genre | Q or click the genre label | Genre label | — |
| Change letter range | Z or click the alphabet label | Alphabet label | — |
| Turn case over | R or TURN OVER | TURN OVER | — |
| Flashlight | F | FLASH | Controller button |
| Survival Mode | V or Information panel | Information panel | V / Information panel |
| Pause | Esc | PAUSE | End the VR session |

The pointer is captured on desktop so mouse movement can look around. Press Esc to release it and pause; select Back Inside to resume. The SP timer starts when the store is entered and stops while the pause screen is active.

## Recreated systems

- **Entry screen:** transparent STOP / INFORMATION / SP header, live entry timer, control legend and a chrome MIDNIGHT / VIDEO 3D sign centred in the store.
- **Store:** two-sided pegboard shelving, painted upper wall bands, front-facing rental covers, spine-out tapes, overhead promotional posters, shelf labels, fluorescent ceiling panels, neon signage, patterned carpet and the wet-floor warning prop.
- **Streaming aisles:** corridor sections are recycled as the player walks, keeping the shop effectively endless without building one enormous world.
- **Browse controls:** working genre and alphabetical-range selectors. The default section is ACTION COMEDY / B–C, matching the supplied reference capture.
- **Tape interaction:** centre-screen raycast selection, click-to-take interaction, and a camera-facing 3D VHS case that slides out from the selected shelf and enlarges in front of the store.
- **Tape inspection:** year, runtime, genre, director, cast, last-rented date and available list information in a crisp panel at the right. The 3D case can be turned to show a printed reverse with the synopsis.
- **Reference records:** the visible BEN-HUR entry uses code 3YS-PPE, last rented 29 SEP 2025, year 2016, runtime 2:05, genre ACTION / DRAMA, director Timur Bekmambetov and cast Jack Huston, Toby Kebbell and Rodrigo Santoro. The TERMINATOR 2 record uses the reference-visible code TZH-BSN, last rented 04 JAN 2021 and the visible Letterboxd list labels.
- **Survival Mode:** 38 separately discoverable anomalies with a counter.
- **WebXR:** headset orientation, thumbstick locomotion, controller selection and controller flashlight / jump actions.
- **Image treatment:** Three.js bloom, depth of field, fog, barrel distortion, chromatic separation, signal ghosting, scanlines, grain and VHS tracking noise.
- **Responsive input:** touch look, movement, run, jump, crouch, flashlight, tape selection, browse sections and pause controls.

## Catalogue and archive limits

This repository ships with 70 curated sample films. It does not contain the creator's personal Letterboxd CSV, watchlist or TMDB archive, so it cannot reproduce the original thousands of unique titles or their private rental history. Only values visible in the supplied reference captures are represented as reference data; the remaining entries use DEMO identifiers and explicitly unavailable archive fields rather than invented dates or ratings.

Public poster artwork is loaded from external image hosts for a subset of the sample titles; each poster remains the property of its respective rights holders. All other sleeves are generated locally as visual fallbacks. The selected case is built in the Three.js scene; the HTML layer only presents its data.

The cases are empty. This experience is for browsing and discovery only: it does not stream, rent, download or sell films.
