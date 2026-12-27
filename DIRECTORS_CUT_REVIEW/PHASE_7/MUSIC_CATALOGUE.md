# Music catalogue

One file, `app/web/src/knowledge/music.json`, feeds the homepage, On Repeat, the café record player, the conversation and the Reading Room. Edit it and rebuild. The build stops on a wrong host, a duplicate ID or a verified entry with no source.

| Artist | Genre shown | Songs | Official links |
| --- | --- | --- | --- |
| Seedhe Maut | Desi hip-hop | Brand New (Lunch Break, 2023), Nanchaku with MC STAN (single, 2021) | Spotify, YouTube, website |
| 21 Savage | Hip-hop and trap | none yet | Spotify, YouTube |
| Taylor Swift | Pop | none yet | Spotify, YouTube, website |
| Olivia Rodrigo | Pop-rock | none yet | Spotify, YouTube, website |

**How each fact was checked.** The four artists and the two songs were named by the owner. Song titles, credits, album and year were matched to Spotify's own pages on 24 December 2026. YouTube links opened to channels with matching names; the verified badge was not confirmed. 21savage.com returned an error, so no website is listed.

**Left empty for the owner:** favourite songs for the other three artists, favourite albums, a personal playlist, notes on why a song matters. The page shows nothing where a field is empty.

**Fields per track:** title, with, album, year, spotify, youtube, note, favourite, verified, source. Set `verified: true` and add a `source` for an entry to appear.

**Artwork.** The sleeves are original lettering drawn for this site. No album covers, photographs or logos are copied. An approved local picture can be named in `artwork`.

## Playback

Spotify's public embed, loaded only after the visitor asks. No key, account or cost, and no audio files are stored here.

- Signed out, Spotify plays short previews. Full songs depend on the visitor's account, region and browser.
- If the player is blocked or takes over 12 seconds, the page says so and offers the official links.
- Closing On Repeat keeps the song going while the visitor stays on the same page. Moving to another room is a page load, so it stops.
- The site shows "Playing" only when Spotify's player reports it.
