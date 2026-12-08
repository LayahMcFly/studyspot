'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { getStoredTheme, setTheme, type ThemeMode } from '@/lib/theme';

const OPTIONS: { value: ThemeMode; label: string; hint: string }[] = [
  { value: 'light', label: 'Light mode', hint: 'Always light' },
  { value: 'dark', label: 'Dark mode', hint: 'Always dark' },
  { value: 'system', label: 'Device mode', hint: 'Match your phone or computer' },
];

export default function Settings() {
  const router = useRouter();
  const [mode, setMode] = useState<ThemeMode>('system');
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setMode(getStoredTheme());
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
      setReady(true);
    });
  }, []);

  function choose(m: ThemeMode) {
    setMode(m);
    setTheme(m);
  }

  async function logOut(scope: 'local' | 'global') {
    setBusy(true);
    setMessage('');
    const { error } = await supabase.auth.signOut({ scope });
    if (error) {
      setBusy(false);
      return setMessage(error.message);
    }
    router.push('/');
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Settings</h1>

      <fieldset className="space-y-2 rounded border bg-white p-4">
        <legend className="px-1 font-semibold">Appearance</legend>
        {OPTIONS.map((o) => (
          <label key={o.value} className="flex cursor-pointer items-center gap-3 rounded p-2 hover:bg-stone-100">
            <input type="radio" name="theme" value={o.value} checked={mode === o.value} onChange={() => choose(o.value)} />
            <span>
              <span className="block font-medium">{o.label}</span>
              <span className="block text-xs text-stone-500">{o.hint}</span>
            </span>
          </label>
        ))}
        <p className="text-xs text-stone-500">Your choice is remembered on this device.</p>
      </fieldset>

      <section className="space-y-3 rounded border bg-white p-4">
        <h2 className="font-semibold">Account</h2>
        {!ready ? (
          <p className="text-sm">Loading...</p>
        ) : email ? (
          <>
            <p className="text-sm text-stone-600">Signed in as {email}</p>
            <div className="space-y-3 pt-4">
              <button type="button" disabled={busy} onClick={() => logOut('local')} className="w-full rounded-lg bg-red-600 px-4 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                Log out
              </button>
              <p className="text-xs text-stone-500">Logs you out on this device only.</p>

              {!confirmAll ? (
                <button type="button" disabled={busy} onClick={() => setConfirmAll(true)} className="w-full rounded-lg border-2 border-red-600 px-4 py-3 font-semibold text-red-600 disabled:opacity-50">
                  Log out of ALL devices
                </button>
              ) : (
                <div role="alertdialog" aria-label="Confirm log out of all devices" className="space-y-2 rounded-lg border-2 border-red-600 p-3">
                  <p className="text-sm font-semibold text-red-600">Log out of ALL devices?</p>
                  <p className="text-sm">This signs you out everywhere you are logged in, including this device. Any other app that shares this login will sign you out too.</p>
                  <div className="flex gap-2">
                    <button type="button" disabled={busy} onClick={() => logOut('global')} className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-50">Yes, log out everywhere</button>
                    <button type="button" disabled={busy} onClick={() => setConfirmAll(false)} className="rounded-lg border px-4 py-2">No, stay logged in</button>
                  </div>
                </div>
              )}
              {message && <p role="status" className="text-sm">{message}</p>}
            </div>
          </>
        ) : (
          <p className="text-sm">You are not logged in. <Link href="/login" className="underline">Log in</Link></p>
        )}
      </section>
    </div>
  );
}
