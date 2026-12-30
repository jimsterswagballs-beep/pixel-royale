# v126 (6.7) Pixel Panic
- No trampolines; Jump Room is the Ball Pit.
- cwNear (crewhud.js): blue arrow to the nearest pixel by walking distance.
- Walls (crewmap.js) are see-through: one mesh, its index sorted far to near when the camera moves; panels 50%, marker lines solid.
- Find Wobble (EVS 19, cwHunt / cwHuntOn / cwHuntEnd / cwHuntTick): our own pet and owner, foes2d/wob.png and gran.png, drawn by tools/draw2d.mjs. Uses c.duck with w:1.
- Events: one minute (EVGAP) after the last one ended, the clock carries over between rounds and is in the snapshot (e). Two at once from round 6.
- Pace: botSpeed 1.5, DF up 9%, CAP one more, shorter breaks. Solo has 75% of the pixels.
- Screen in VT323 (fonts/vt323.woff2, OFL), black and white. Own sounds cw* in audio.js.
