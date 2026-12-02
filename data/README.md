# Catalogue data architecture

## Sources

- **MusicBrainz** is the canonical source for release-group identity, album title, artist credit, earliest release year and community genre/tag metadata. The public web service is free for non-commercial use only, requires a meaningful User-Agent and must not be queried more than once per second per application. Label, country, pressing format and track list belong to individual release records; this first snapshot deliberately does not invent those fields when it has only resolved a release group.
- **Cover Art Archive** is queried by MusicBrainz release-group MBID for front-cover metadata and image variants (250, 500 and original). The synchronizer upgrades the archive's legacy `http://` image URLs to `https://` and only marks a cover available when at least one usable image URL exists. A missing front cover is a normal catalogue state, not a fatal error. Its metadata identifies the image and source release, but availability does not grant a blanket image-reuse licence.
- **Discogs** is not used as the default image source. Its API terms distinguish CC0 metadata from restricted marketplace/user/image data; every image's rights and use case would need separate review.

## Static catalogue pipeline

Run `node scripts/sync-catalog.mjs --per-rack 6` from the repository root to regenerate `data/catalog.json`. The synchronizer uses the verified MusicBrainz artist MBIDs pinned in `data/catalog-seeds.json`, browses their album release groups, prioritizes primary albums without secondary classifications such as live, compilation or remix, and retains credits led by the seeded artist (with at most one additional credited artist). The soundtrack rack also accepts releases explicitly tagged as soundtracks. It then selects a spread of dates from each eligible discography. Front-cover metadata is resolved through Cover Art Archive. It validates the complete result before atomically replacing the JSON snapshot.

The pipeline uses Node's built-in `fetch`; no API key or browser-side network integration is required. MusicBrainz calls are serialized with a minimum 1.6-second interval, a descriptive User-Agent, timeout handling and exponential backoff on HTTP 429/503 responses. Cover Art Archive 404 responses are recorded as `status: missing`; transient API errors stop the sync rather than silently misclassifying artwork. The offline self-tests cover album-type filtering, soundtrack exceptions, URL normalization and the missing-cover fallback.

GitHub Actions runs the sync when its seed, schema or synchronizer changes, and can also be started manually. It commits only the generated JSON snapshot. The sync job never runs during gameplay.

The first discovery set contains two curated artists for each of the eight display racks. Six albums per rack are the initial target (48 in total), but the actual number can be lower if MusicBrainz has fewer usable release groups or an artist match is ambiguous. This is a curated starting selection, not the complete MusicBrainz database and not a statement of stock held by a real shop. Increase or change the seeds to expand the selection.

## Runtime design

The GitHub Pages site is static. Do not query MusicBrainz on every animation frame, do not fetch one record at a time while the player walks, and do not make the 3D scene depend on the API being online. The offline sync produces a local JSON snapshot; the browser reads that file once before constructing the scene. The 3D cover textures then load progressively through a queue capped at three concurrent image requests (two on touch devices), using the 500px Cover Art Archive thumbnails. The existing per-album texture objects are updated in place, so every instanced jacket, wall display, entrance crate and selected-record model receives the real image without rebuilding the scene. Missing or failed images retain the generated house fallback.

## Identity and artwork rules

- Use the MusicBrainz **release-group MBID** as the stable album identity; individual pressings remain separate release entities when needed.
- Keep source URL and retrieval timestamp with each item.
- Preserve the full genre/tag list; map a record to one primary display rack through `data/genre-racks.json`, without throwing away secondary styles. The artist's curated seed rack takes precedence when broad crossover tags would otherwise send an LP to an unrelated bin; `rackSource` records whether MusicBrainz tags confirmed that preferred rack or the editorial seed supplied it.
- Do not invent MBIDs, labels, track lists, cover URLs or rights statements. Fields unavailable from a release-group response remain absent or null.
- Keep provider attribution and a rights note. Do not download or mirror cover image files into the repository unless their licence permits it.
- Treat missing covers and ambiguous genre assignments as expected states. Ambiguous artist identity is not silently resolved: add a country or disambiguation to the seed.
- **Commercial-use warning:** MusicBrainz explicitly limits free API access to non-commercial use. A commercial deployment must obtain the appropriate permission or choose a source whose terms cover that use. Cover image rights must be assessed separately.

## Validation

`catalog.schema.json` describes each normalized real release-group record. Run `node scripts/sync-catalog.mjs --self-test` for offline synchronizer regression checks. The browser smoke workflow runs these checks before the Playwright scene tests. The scene now consumes the validated 48-record snapshot directly. The eight physical rack IDs drive the physical crates without genre-string heuristics: each aisle section contains two different six-album racks, with the eight styles presented over four consecutive sections before repeating along the endless aisle. Rack headers and decorative wall sleeves use the same rack selection. R&B and jazz still share one top-level browse filter, while reggae/dub and soundtracks have their own filters. Pressing-specific label, format and track-list fields remain absent when the source has only provided release-group metadata.
