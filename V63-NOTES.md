# v63: melee remake and Dynasty weapon models
- melee.js (new): state machine (wind, charge, rec), 3-step combo, heavy (hold then release), guard and parry, backstab, lunge, whiff penalty, first-person pose (meleePose). Per-weapon feel in the STY table at the top.
- combat.js: tickWeapon hands melee weapons to meleeUpdate; hostMelee now calls hostMeleeArc; damage() calls meleeGuard (old Wok-only block removed).
- netsync.js: the 'melee' message carries step `s` and heavy `h`; the host runs meleeFromNet.
- abilities.js: new vfx 'meleehit' and 'parry'. movement.js: updateViewmodel calls meleePose.
- shared.js: all Dynasty weapon models rewritten (20).
- Tested headless (BR 200 s, Siege 230 s, Outbreak, all 12 kitchen weapons, melee combo/heavy/parry/backstab numbers, poses). Not tested: multiplayer, real mouse input, or the feel of the timings.
- Tuning: BASE/STY at the top of melee.js, CHARGE/MAXCH/COMBO_WIN/PARRY_WIN under them.
