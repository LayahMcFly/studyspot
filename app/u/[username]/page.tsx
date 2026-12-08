'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import ProfileHeader, { type ExtrasView, type ProfileView } from '@/components/ProfileHeader';
import { safeUrl, type Block } from '@/lib/blocks';

export default function PublicProfile() {
  const params = useParams<{ username: string }>();
  const username = decodeURIComponent(String(params?.username ?? ''));
  const [state, setState] = useState<'loading' | 'missing' | 'ready'>('loading');
  const [profile, setProfile] = useState<ProfileView | null>(null);
  const [extras, setExtras] = useState<ExtrasView | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);

  useEffect(() => {
    (async () => {
      const { data: p } = await supabase
        .from('profiles')
        .select('id, username, display_name, bio, avatar_path, banner_path')
        .eq('username', username)
        .maybeSingle();
      if (!p) return setState('missing');
      setProfile(p as ProfileView);
      const { data: x } = await supabase.from('profile_extras_public').select('gender, age, zodiac').eq('profile_id', p.id).maybeSingle();
      setExtras((x as ExtrasView) ?? null);
      const { data: b } = await supabase.from('profile_blocks').select('*').eq('profile_id', p.id).eq('visibility', 'public').order('position');
      setBlocks((b as Block[]) ?? []);
      setState('ready');
    })();
  }, [username]);

  if (state === 'loading') return <p>Loading...</p>;
  if (state === 'missing' || !profile) {
    return <p>We could not find that profile. <Link href="/feed" className="underline">Back to feed</Link></p>;
  }

  return (
    <div className="space-y-4">
      <ProfileHeader profile={profile} extras={extras} />
      <div className="space-y-2">
        {blocks.map((b) => {
          const text = b.content.text ?? '';
          if (b.type === 'heading') return <h3 key={b.id} className="text-xl font-bold">{text}</h3>;
          if (b.type === 'todo') return <p key={b.id}>{b.content.checked ? '\u2611' : '\u2610'} {text}</p>;
          if (b.type === 'embed') {
            const url = safeUrl(text);
            return url ? <p key={b.id}><a href={url} target="_blank" rel="noopener noreferrer nofollow" className="text-indigo-600 underline">{text}</a></p> : null;
          }
          return <p key={b.id} className="whitespace-pre-wrap">{text}</p>;
        })}
      </div>
    </div>
  );
}
