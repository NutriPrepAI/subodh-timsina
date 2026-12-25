# को हो? — नेपाली इम्पोस्टर

An original Nepali-language, mobile-first party game. Play offline on one phone or create a private online room and share its six-character code.

- 3–12 players; one impostor, or two impostors with six or more players.
- 8 Nepali categories, 250+ words, random roles per round.
- Private role reveal, discussion countdown, private votes, reveal and cumulative scores.
- PWA: add the site to an iPhone or Android home screen; after the first visit, one-phone mode can work offline.
- Online rooms use a dedicated Supabase database and Edge Function. They expire 12 hours after creation. No email/login is required. Online updates use polling while a page is visible.

## Development
Run `npm test` for game engine tests. Run `npm run serve`, then open `http://localhost:8080`. No npm dependencies or build steps are needed.

## Deployment
1. Serve this folder with GitHub Pages (branch main, root).
2. The SQL in `supabase/migrations` creates the room table with RLS enabled and no browser role privileges.
3. Deploy `supabase/functions/imposter-game` to a dedicated Supabase project. Set JWT verification on; the frontend uses the project's legacy public anon JWT for gateway compatibility. User-specific authorization is by a random, hashed room member token.
4. Update `config.js` with your function URL and public anon key. Never place the service role key in the frontend.
5. The function checks each member token and exposes only each member's own role; writes use revision checking to avoid simultaneous update conflicts. The service role stays on the Edge Function.

This party-game backend is designed for small private groups, not a public high-traffic service. Add bot/rate controls and monitoring before opening it to a wide audience.
