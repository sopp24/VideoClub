# Midnight Video

A first-person browser reconstruction inspired by [Cuchillo Midnight Video](https://midnightvideo.cuchillo.rocks/). The experience is a Three.js/WebGL VHS shop: walk the aisles, browse a section, pull a case from the shelf, turn it over, and inspect its information.

## Run locally

Serve the repository as a static site (for example with the VS Code Live Server extension), or publish it with GitHub Pages. The application loads Three.js 0.170 from jsDelivr. The pixel font, 3D logo font and selected public poster artwork are external assets, so an internet connection is required. If a poster host is unavailable, the shelf and case use a generated sleeve instead.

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

The visual output is intentionally kept clear: the render goes straight from the Three.js scene to the canvas, without a VHS or CRT post-processing layer. The store, shelf labels and tape artwork should remain readable across the full aisle.

- **Entry screen:** transparent STOP / INFORMATION / SP header, live entry timer, control legend and a chrome MIDNIGHT / VIDEO 3D sign centred in the store.
- **Store:** two-sided pegboard shelving, painted upper wall bands, front-facing rental covers, spine-out tapes, overhead promotional posters, shelf labels, fluorescent ceiling panels, neon signage, patterned carpet and the wet-floor warning prop.
- **Streaming aisles:** corridor sections are recycled as the player walks, keeping the shop effectively endless without building one enormous world.
- **Browse controls:** working genre and alphabetical-range selectors. The default section is ACTION COMEDY / B–C, matching the supplied reference capture.
- **Tape interaction:** centre-screen raycast selection, click-to-take interaction, and a camera-facing 3D VHS case that slides out from the selected shelf and enlarges in front of the store.
- **Tape inspection:** year, runtime, genre, director, cast, last-rented date or hold status, and Letterboxd list information in a crisp panel at the right. The 3D case can be turned to show a printed reverse with a strip of stills, synopsis, cast credits and a rental-record panel.
- **Reference records:** BEN-HUR uses code 3YS-PPE and last rented 29 SEP 2025. TERMINATOR 2 uses code TZH-BSN and last rented 04 JAN 2021. The supplied screen recording also shows STEP BROTHERS (code 2DR-AMC, last rented 09 JUL 2025, list ONE MILLION WATCHED CLUB) and BULLY (code REO-B3B, ON HOLD SINCE 20 APR 2026, list NO HOPE). Their year, runtime, genre, director and cast values are taken from the visible tape-info panels.
- **Survival Mode:** 38 separately discoverable anomalies with a counter.
- **WebXR:** headset orientation, thumbstick locomotion, controller selection and controller flashlight / jump actions.
- **Sleeve artwork:** reference-inspired MIDNIGHT VIDEO header, multicolour tape stripe, list sticker, staff-rating stamp and rewind footer are composited over the STEP BROTHERS and BULLY artwork; their reverse covers include stills and a rental slip.
- **Image treatment:** direct, unfiltered Three.js rendering with no VHS shader, scanlines, grain overlay, chromatic distortion, bloom or depth-of-field blur. Mild atmospheric haze and practical fluorescent lighting preserve depth without obscuring shelf detail.
- **Responsive input:** touch look, movement, run, jump, crouch, flashlight, tape selection, browse sections and pause controls.

## Catalogue and archive limits

This repository ships with 72 curated sample films. It does not contain the creator's personal Letterboxd CSV, watchlist or TMDB archive, so it cannot reproduce the original thousands of unique titles or their private rental history. Only values visible in the supplied reference captures are represented as reference data; the remaining entries use DEMO identifiers and explicitly unavailable archive fields rather than invented dates or ratings.

Public poster artwork is loaded from external image hosts for a subset of the sample titles; each poster remains the property of its respective rights holders. All other sleeves are generated locally as visual fallbacks. The selected case is built in the Three.js scene; the HTML layer only presents its data.

The cases are empty. This experience is for browsing and discovery only: it does not stream, rent, download or sell films.
