'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { isAllowedAge } from '@/lib/age';

export default function SignUp() {
  const [msg, setMsg] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const birthdate = String(f.get('birthdate'));
    if (!isAllowedAge(birthdate)) {
      setMsg('StudySpot is for students ages 13 to 19.');
      return;
    }
    const { error } = await supabase.auth.signUp({
      email: String(f.get('email')),
      password: String(f.get('password')),
      options: { data: { username: String(f.get('username')), birthdate } },
    });
    setMsg(error ? error.message : 'Check your email to confirm your account.');
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">Create your account</h1>
      <label className="block">Username
        <input name="username" required minLength={3} maxLength={24} className="mt-1 w-full rounded border p-2" />
      </label>
      <label className="block">Email
        <input name="email" type="email" required className="mt-1 w-full rounded border p-2" />
      </label>
      <label className="block">Password
        <input name="password" type="password" required minLength={8} className="mt-1 w-full rounded border p-2" />
      </label>
      <label className="block">Birthday
        <input name="birthdate" type="date" required className="mt-1 w-full rounded border p-2" />
      </label>
      <button className="w-full rounded-lg bg-indigo-600 py-2 text-white">Sign up</button>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </form>
  );
}
