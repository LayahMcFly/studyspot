# Phase 4 notes

- Run `supabase/migrations/0004_chat_moderation.sql` after 0003.
- `/messages`: 1:1 tutoring chat with realtime updates. Start a chat by typing a username. Block button and per-message Report.
- Blocking works both ways: neither person can start a chat or send messages once either has blocked the other.
- Rate limits (database triggers): 20 messages, 5 posts, 10 answers, 10 reports per minute per user.
- Message checks: length, link count, repeated-character spam.
- `/admin/reports`: moderators see open reports and resolve them. To make yourself a moderator, run this in the Supabase SQL editor: `update public.profiles set is_moderator = true where username = 'YOUR_NAME';` Users cannot change this flag themselves.
- The feed now links each card to its post page.

Known gaps before any public launch:
- Group chats (schema supports them, the UI only starts 1:1 chats).
- Report buttons are only on chat messages so far. Add them to post and answer pages.
- Blocked users' posts are not hidden from the blocker yet.
- No "only people I follow" DM setting, and no follow system yet.
- No profanity filter, no email verification enforcement, no parent/guardian flow.
- School-only visibility, helpfulness points, Tutor badges, drag-and-drop blocks, rich text and math.
- Get a lawyer to review COPPA/FERPA and write real privacy and terms pages.
