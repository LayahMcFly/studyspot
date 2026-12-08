'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export interface ProfileView {
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_path: string | null;
  banner_path: string | null;
}

export interface ExtrasView {
  gender: string | null;
  age: number | null;
  zodiac: string | null;
}

function useSignedUrl(path: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    if (!path) {
      setUrl(null);
      return;
    }
    supabase.storage
      .from('profile-images')
      .createSignedUrl(path, 3600)
      .then(({ data }) => {
        if (live) setUrl(data?.signedUrl ?? null);
      });
    return () => {
      live = false;
    };
  }, [path]);
  return url;
}

export default function ProfileHeader({ profile, extras }: { profile: ProfileView; extras: ExtrasView | null }) {
  const bannerUrl = useSignedUrl(profile.banner_path);
  const avatarUrl = useSignedUrl(profile.avatar_path);
  const name = profile.display_name || profile.username;

  const chips: string[] = [];
  if (extras?.age != null) chips.push(`Age ${extras.age}`);
  if (extras?.gender) chips.push(extras.gender);
  if (extras?.zodiac) chips.push(extras.zodiac);

  return (
    <section className="overflow-hidden rounded-xl border bg-white">
      <div className="h-32 w-full bg-gradient-to-r from-indigo-400 to-purple-400 sm:h-40">
        {bannerUrl && <img src={bannerUrl} alt="" className="h-full w-full object-cover" />}
      </div>
      <div className="px-4 pb-4">
        <div className="-mt-10">
          {avatarUrl ? (
            <img src={avatarUrl} alt={`${name} profile picture`} className="h-20 w-20 rounded-full border-4 border-white bg-white object-cover" />
          ) : (
            <div aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-indigo-600 text-2xl font-bold text-white">
              {name.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <h2 className="mt-2 text-xl font-bold">{name}</h2>
        <p className="text-sm text-stone-500">@{profile.username}</p>
        {profile.bio && <p className="mt-2 whitespace-pre-wrap">{profile.bio}</p>}
        {chips.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {chips.map((c) => (
              <li key={c} className="rounded-full bg-stone-100 px-3 py-1 text-sm">{c}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
