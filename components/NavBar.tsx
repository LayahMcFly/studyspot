'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export default function NavBar() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setEmail(data.session?.user.email ?? null);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function logOut() {
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  }

  return (
    <header className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-6 pt-4 text-sm">
      <Link href={email ? '/feed' : '/'} className="text-lg font-bold text-indigo-600">StudySpot</Link>
      {ready && (
        <nav className="flex items-center gap-3">
          {email ? (
            <>
              <Link href="/feed" className="underline">Feed</Link>
              <Link href="/notes/new" className="underline">New post</Link>
              <Link href="/messages" className="underline">Chat</Link>
              <button onClick={logOut} className="rounded border px-3 py-1">Log out</button>
            </>
          ) : (
            <>
              <Link href="/login" className="underline">Log in</Link>
              <Link href="/signup" className="rounded bg-indigo-600 px-3 py-1 text-white">Sign up</Link>
            </>
          )}
        </nav>
      )}
    </header>
  );
}
