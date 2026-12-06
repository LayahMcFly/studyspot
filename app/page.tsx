import Link from 'next/link';

export default function Home() {
  return (
    <section className="space-y-6 pt-16 text-center">
      <h1 className="text-4xl font-bold">StudySpot</h1>
      <p className="text-lg text-stone-600">
        Share notes, ask questions, and tutor each other. Learning, but social.
      </p>
      <div className="flex justify-center gap-3">
        <Link href="/signup" className="rounded-lg bg-indigo-600 px-5 py-2 text-white">Sign up</Link>
        <Link href="/login" className="rounded-lg border px-5 py-2">Log in</Link>
      </div>
    </section>
  );
}
