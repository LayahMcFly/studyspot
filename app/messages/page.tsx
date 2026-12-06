'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import Chat from '@/components/Chat';

export default function Messages() {
  const [userId, setUserId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id ?? null);
      setReady(true);
    });
  }, []);

  if (!ready) return <p>Loading...</p>;
  if (!userId) return <p>Please <Link href="/login" className="underline">log in</Link> to use tutoring chat.</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Tutoring chat</h1>
      <p className="text-sm text-stone-600">Be kind and keep it about learning. You can block or report anyone.</p>
      <Chat userId={userId} />
    </div>
  );
}
