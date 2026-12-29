# v109 (5.3)
- inspect.js: shop inspect. A stand-in game (Object.create(game)) draws one player on its own stage. app.inspect(key), app.tryOn
- shop.js: priceOf (daily 25% off, by UTC date), search, filters, sort
- endings.js: films fn_* (last elimination, one per weapon type), vc_cards, vc_rumble, vc_squad, in_dead. Started with game.filmPlay(id,ents,crowd,done,extra)
- extras.js: highlight (hl*), damage summary (dl*), monster intros (meet*, message 'met'), bus rides (ride*, seed), mode tips, party vote (vote0/vote/votes), Wild Cards levels (rgLevel, RG_LV)
- darkcull.js: in Dead Air every instanced batch is packed to what is near. Restored at dawn and when the match ends
- rogue.js: ten cards with lv (level needed). The level travels as cos.rgl
