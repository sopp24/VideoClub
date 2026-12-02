# Catalogue data architecture

## Sources

- **MusicBrainz** is the canonical source for release-group identity, title, artist credit, release year, labels, formats, track lists and community genre/tag metadata. The public web service is free for non-commercial use, requires a meaningful User-Agent and must not be queried more than once per second per application.
- **Cover Art Archive** is queried by MusicBrainz release-group MBID for front-cover metadata and image variants (250, 500 and original). A missing cover is a normal catalogue state, not a fatal error.
- **Discogs** is not used as the default image source. Its API terms distinguish CC0 metadata from restricted marketplace/user/image data; every image's rights and use case would need separate review.

## Runtime design

The GitHub Pages site is static. Do not query MusicBrainz on every animation frame, do not fetch one record at a time while the player walks, and do not make the 3D scene depend on the API being online. The intended flow is an offline catalogue sync that produces a versioned JSON snapshot, then a lightweight client-side loader that reads that local snapshot. Cover art is loaded lazily only for nearby records or the inspection panel, with a placeholder when unavailable.

## Identity and artwork rules

- Use the MusicBrainz **release-group MBID** as the stable album identity; individual pressings remain separate release entities when needed.
- Keep source URL and retrieval timestamp with each item.
- Preserve the full genre/tag list; map a record to one primary display rack through `data/genre-racks.json`, without throwing away secondary styles.
- Never fabricate an MBID, label, track list, cover URL or rights statement.
- Cover Art Archive availability does not itself grant a blanket copyright licence. Keep provider/source attribution and a rights note; do not mirror image files into the repository unless their licence permits it.
- Treat missing covers and ambiguous genre assignments as expected states.

## Validation

`catalog.schema.json` defines the normalized record shape. The initial 48-record scene catalogue remains in place during this foundation phase; replacing it is deferred until the sourced snapshot has been validated. This avoids breaking the current rack geometry, instanced meshes, collision layout or controls before the new data has been checked.
