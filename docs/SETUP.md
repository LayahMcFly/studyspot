# StudySpot setup

1. Create a Supabase project and copy the URL and anon key into `.env.local` (see `.env.example`).
2. Run `supabase/migrations/0001_init.sql` in the Supabase SQL editor.
3. `npm install` then `npm run dev`.
4. `npm test` runs the age gate tests.

## Roadmap
- Phase 2: Notion-style profile blocks, notes editor, feed
- Phase 3: Q&A, PDF/video/link sharing
- Phase 4: tutoring chat, reports, blocking, admin page

Note: get legal review (COPPA/FERPA) before any public launch.
