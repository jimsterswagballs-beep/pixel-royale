# v104 (version 4.8)

- `victory.js`: victory scenes (slot `vc` in cosmetics.js, chosen by the winner, seen by everybody). `vc_crown` is the old coronation in finalfilm.js and is free. They play after every win in every mode, can be skipped, and can be watched from the shop (`VicPreview` uses `app.cut`). Little tunes: `audio.tune`.
- `meleemoves.js`: the three strikes and the heavy of every melee weapon (numbers + animation). `melee.js` runs them; `mv` events let everyone see them. Heavies that hit several times go through `mLater`.
- `death.js`: four ways to be eliminated (launch, blast, slice, fade). Dissolve and cut are in `crispMat`.
- `busin.js`: cloud wipe instead of the black fade, camera flight round the bus, jump kick.
- The character drawings and how the characters move are unchanged.
- MAPVER 104.
