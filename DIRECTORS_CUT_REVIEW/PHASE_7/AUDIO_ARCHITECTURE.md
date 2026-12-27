# Audio

Two sources, kept apart: `src/audio.ts` makes every sound the site owns, `src/music/player.ts` talks to Spotify's embed.

| Rule | How |
| --- | --- |
| Silent by default | Room sound is off until chosen in Settings or with a room's button. The choice is saved. |
| Never before a gesture | The audio context is not created until a click or key press on that page, even if sound was left on. |
| One ambience at a time | A single slot. Rain in the café, birds in the Reading Room. Starting one stops the other. |
| Music leads | When Spotify reports playback, the room drops to 12% and object sounds stop. It returns on pause. |
| No sound after leaving | Suspended when the tab is hidden or the page is left. |
| Failure is quiet | A missing recording leaves a silent room and a working control. |
| Decoded once | Switching sound off and on reuses the prepared loop. |

**Record player.** The platter turns, the arm moves and the lamp lights only while Spotify reports a playing track. It is the visitor's real playback state, never decoration.

**Recordings.** The rain and birds are the field recordings already credited in `ROOM_REVIEW/PHASE_4`. Cup, page and needle sounds are generated in the browser.

**Tested** (`tests/music.py`, production build, Chrome): no context or outside request before interaction, one loop after repeated toggling, real playback reported, ducking to 0.12 and back to 0.99, needle lift, Back, blocked player. Volume was measured from the audio graph with the browser muted. Nobody has listened to the mix yet.
