[README.md](https://github.com/user-attachments/files/35837754/README.md)
# Touchline Star

A football career game in the spirit of New Star Soccer: from a trial at sixteen to the very top. Top-down 2D matches, a living football world, and your own player's career.

## Play

It's one self-contained file: open `index.html` in a browser, or host the folder on any static host (for example GitHub Pages: Settings → Pages → Deploy from branch → `main`, root).

## Free practice

Choose **Free practice** on the player setup screen or in **Train** during a career. Pick one of 26 situations, a difficulty and the conditions. All five skills are set to 55 in practice. You can repeat a moment without spending energy or an action, and the results stay out of your career stats.

- For shots and passes, pull back to aim and release. Tap the ball as the ring or timing band turns gold. Tap low for lift or off-centre to bend the ball.
- For crosses coming your way, hold your aim and release as the ring closes around your player.
- For dribbling, passing moves and interceptions, flick in the direction you want to go. On an interception, tap to lunge when the ball is in flight.
- Tap the pitch during a goal replay to skip it. The pause button in a career match lets you resume the same play.

**Calm mode** reduces movement and flashes. **Lighter graphics** reduces rendering detail for slower devices.

## Saving

- On a device: three save slots and the Hall of Fame are kept in the browser (localStorage).
- When played as a page in Claude, saves are also backed up privately to the player's Claude account.

## Status

Playable prototype. Next steps toward the App Store: a native app build (e.g. Capacitor), in-app purchases, and testing on older phones.

## Gameplay checks

Run `node tests/gameplay.cjs` with Node.js 18 or newer. The checks simulate the 26 moments across five engine tiers and five conditions, then check replay timing, practice isolation, touch cancellation and pausing. No packages are required.

To compare results with a previous build, pass its local HTML file as a second argument, for example `node tests/gameplay.cjs ../previous/index.html`. The same gestures and random seeds run against both versions. These checks run without rendering. For a visual check, try a corner, a goal-line block, an overhead kick and a penalty in portrait and landscape on a phone.
