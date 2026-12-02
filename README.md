# Reco Game Log (phone companion)

A web app for the phone: one person taps along during a game, and Reco
turns the log into cuts (stoppages) and, later, an on-video scoreboard.
It is plain HTML/JS with no build step, works offline once opened, and
installs to the home screen ("Add to Home Screen").

## Using it

1. Enter the sport and the team names, tap **Ready**.
2. Start the cameras, hold the phone next to them and tap **Sync tone**.
   Repeat each time the cameras restart (half-time, new battery).
3. **Start game** at kick-off / tip-off; **Pause** when play stops and
   **Resume** when it restarts.
4. Score buttons as teams score. **−1** takes a point off the team's last
   score (so a wrong +3 becomes +2), rather than recording a drop.
5. **End game**, then **Share log** to get the `.recolog.json` file to the
   computer. In Reco: **Import game log**.

## Running it locally

```powershell
python -m http.server 8642 --directory companion
```

Open <http://localhost:8642>. A phone needs HTTPS for the offline mode,
the screen wake lock and sharing, so serve it from GitHub Pages (or any
HTTPS host) for real use. When changing files, bump `VERSION` in `sw.js`.

## Log format (version 1)

```json
{
  "format": "reco-game-log",
  "version": 1,
  "app": "reco-companion 0.1",
  "sport": "soccer",
  "home": { "name": "Riverside FC", "short": "RIV", "color": "#1e6fd9" },
  "away": { "name": "Hill United", "short": "HU", "color": "#d93a1e" },
  "created_ms": 1764686400000,
  "tz_offset_min": -300,
  "events": [
    { "ms": 1764686410000, "kind": "tone" },
    { "ms": 1764686700000, "kind": "start" },
    { "ms": 1764686950000, "kind": "pause" },
    { "ms": 1764686990000, "kind": "resume" },
    { "ms": 1764687100000, "kind": "score", "team": "home", "points": 1 },
    { "ms": 1764692100000, "kind": "end" }
  ]
}
```

- `ms`: the phone's clock, Unix milliseconds. Events are in tap order.
- `sport`: `soccer` or `basketball` (which score buttons were shown).
- `kind`:
  - `start` / `end`: the game; footage before and after is trimmed.
  - `pause` / `resume`: a stoppage; cut when long enough.
  - `score`: `team` (`home` / `away`) scored `points` (already corrected
    by −1 taps).
  - `tone`: the sync tone started playing (see below).
  - `whistle`: a marker to line the log up by hand when there is no tone.
- `tz_offset_min`: the phone's time zone (minutes east of UTC), for
  showing times.

## The sync tone

Three rising chirps, 1500 → 4500 Hz, 0.3 s each, starting at 0, 0.4 and
1.1 s, with 10 ms fades (`tone.js`; Reco's detector in
`crates/reco-calibrate/src/sync_tone.rs` uses the same signal). Reco finds
it in the left camera's sound, which ties the phone's clock to the video
for that recording. A recording without a tone is placed by the camera's
file times instead, and can be moved by hand.
