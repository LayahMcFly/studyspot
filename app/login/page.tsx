'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export default function LogIn() {
  const router = useRouter();
  const [msg, setMsg] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get('email')),
      password: String(f.get('password')),
    });
    if (error) {
      setMsg(error.message);
      return;
    }
    setMsg('Logged in! Taking you to your feed...');
    router.push('/feed');
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">Welcome back</h1>
      <label className="block">Email
        <input name="email" type="email" required className="mt-1 w-full rounded border p-2" />
      </label>
      <label className="block">Password
        <input name="password" type="password" required className="mt-1 w-full rounded border p-2" />
      </label>
      <button className="w-full rounded-lg bg-indigo-600 py-2 text-white">Log in</button>
      {msg && <p role="status" className="text-sm">{msg}</p>}
      <p className="text-center text-sm">
        New here? <Link href="/signup" className="text-indigo-600 underline">Create an account</Link>
      </p>
    </form>
  );
}
