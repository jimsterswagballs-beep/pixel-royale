# v93: Firebase accounts, saves and friends
- fbapi.js answers the same /api/... calls as server.mjs, on Firebase project pixel-royale-88775 (Email/Password login + Realtime Database). The header comment has the data layout.
- database.rules.json is what protects the data. Paste it into Firebase > Realtime Database > Rules. The login domain in it must match DOMAIN in fbapi.js.
- Every new login is a Firebase account. Device accounts (local:) and GUN accounts (gun:) keep working and can be moved with the box on Profile > Account; a device account also moves by itself when its name and password are typed into Log in.
- No password reset: usernames sign in as <name>@pixel-royale-88775.firebaseapp.com, which receives no mail.
- Tested with Google's auth emulator and a stand-in Realtime Database that enforces the rules file with the targaryen rules engine. Not tested against the live project.
- Pirate Cal and Deep Diver Doran art and Attack of the Sans (cutscene song) are saved for Season 4 and are not used by the game yet.
