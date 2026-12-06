'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import BlockEditor from '@/components/BlockEditor';

export default function Profile() {
  const [userId, setUserId] = useState<string | null>(null);
  const [name, setName] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const id = data.user?.id ?? null;
      setUserId(id);
      if (id) {
        const { data: p } = await supabase.from('profiles').select('username').eq('id', id).single();
        setName(p?.username ?? '');
      }
    });
  }, []);

  if (!userId) return <p>Please <Link href="/login" className="underline">log in</Link> to edit your profile.</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">📘 {name}</h1>
      <p className="text-stone-600">Build your page. Type / to add blocks, and choose who sees each one.</p>
      <BlockEditor userId={userId} />
    </div>
  );
}
