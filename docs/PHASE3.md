# Phase 3 notes

- Run `supabase/migrations/0003_answers_resources.sql` after 0002. It also creates a private `pdfs` storage bucket (20MB limit, PDF only).
- `/post/[id]`: view a post, like and save it, read resources, and answer (questions) or comment (notes/resources).
- Post authors can accept one answer on their question. Accepting runs through the `accept_answer` database function so nobody else can fake it.
- Resources: paste a link, a YouTube or Vimeo URL (embedded with privacy-friendly players), or upload a PDF. PDFs open with short-lived signed links.

Known gaps: feed cards do not link to /post/[id] yet, helpfulness points and Tutor badges, report buttons (Phase 4), video file uploads, link preview images, school-only visibility.
