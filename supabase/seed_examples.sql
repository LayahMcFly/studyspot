-- StudySpot example posts. NOT run automatically.
-- Before running: replace YOUR_USERNAME below with a real StudySpot username (must exist in public.profiles).
-- Run once in the Supabase SQL editor. All posts are public.

insert into public.posts (author_id, type, subject, title, body, visibility)
select p.id, v.type, v.subject, v.title, v.body, 'public'
from public.profiles p,
(values
  ('note', 'math', 'Quadratic formula cheat sheet',
   $b$For ax^2 + bx + c = 0, x = (-b +/- sqrt(b^2 - 4ac)) / (2a).

The discriminant b^2 - 4ac tells you what to expect:
- Positive: two real solutions
- Zero: one repeated solution
- Negative: no real solutions

Example: x^2 - 5x + 6 = 0 gives a=1, b=-5, c=6. The discriminant is 25 - 24 = 1, so x = (5 +/- 1) / 2, which is 3 or 2.$b$),
  ('note', 'science', 'Mitosis vs meiosis at a glance',
   $b$Mitosis: 1 division, 2 identical body cells, same chromosome number as the parent cell. Used for growth and repair.

Meiosis: 2 divisions, 4 different sex cells, half the chromosome number. Used for making gametes.

Memory trick: mitosis = My Two (identical) cells. Meiosis = Making sex cells.$b$),
  ('question', 'english', 'How do I write a stronger thesis statement?',
   $b$My essay thesis keeps coming out as a plain fact, like 'Social media affects teens.' My teacher says it needs an argument.

How do you turn a topic into a claim someone could disagree with? Any examples would help.$b$),
  ('note', 'history', 'Causes of World War I (MAIN)',
   $b$A quick way to remember the long-term causes:
- Militarism: arms races and big armies
- Alliances: Triple Entente vs Triple Alliance
- Imperialism: competition over colonies
- Nationalism: pride and independence movements

The spark was the 1914 assassination of Archduke Franz Ferdinand in Sarajevo, which set the alliances in motion.$b$),
  ('note', 'cs', 'Big-O in plain words',
   $b$Big-O describes how an algorithm's work grows as the input gets bigger.
- O(1): same work no matter the size (grabbing an array item by index)
- O(log n): halves the problem each step (binary search)
- O(n): looks at everything once (a simple loop)
- O(n^2): loop inside a loop (comparing every pair)

Rule of thumb: ignore constants and keep the biggest term.$b$),
  ('question', 'languages', 'Ser vs estar in Spanish: when do I use which?',
   $b$I keep mixing them up. I was taught 'ser is permanent and estar is temporary' but that doesn't seem to always work (like 'esta muerto').

Is there a better rule? Please share examples.$b$),
  ('resource', 'other', 'Study habits that actually work',
   $b$- Active recall: close your notes and quiz yourself.
- Spaced repetition: review after 1 day, 3 days, 1 week.
- Pomodoro: 25 minutes focused, 5 minutes break.
- Teach it: explain the topic out loud to a friend or the wall.
- Sleep: memory gets stored overnight, so skip the all-nighter.$b$)
) as v(type, subject, title, body)
where p.username = 'YOUR_USERNAME';
