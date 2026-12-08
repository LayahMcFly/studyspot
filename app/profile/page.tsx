'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import BlockEditor from '@/components/BlockEditor';
import ProfileHeader, { type ExtrasView, type ProfileView } from '@/components/ProfileHeader';
import { useToast } from '@/components/Toast';

const ZODIAC = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const GENDERS = ['Girl', 'Boy', 'Non-binary', 'Prefer not to say'];
const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_BYTES = 2 * 1024 * 1024;

type Kind = 'avatar' | 'banner';

export default function Profile() {
  const toast = useToast();
  const [userId, setUserId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [profile, setProfile] = useState<ProfileView | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [gender, setGender] = useState('');
  const [age, setAge] = useState('');
  const [zodiac, setZodiac] = useState('');
  const [showGender, setShowGender] = useState(false);
  const [showAge, setShowAge] = useState(false);
  const [showZodiac, setShowZodiac] = useState(false);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      const id = data.user?.id ?? null;
      setUserId(id);
      if (id) {
        const { data: p } = await supabase
          .from('profiles')
          .select('username, display_name, bio, avatar_path, banner_path')
          .eq('id', id)
          .maybeSingle();
        if (p) {
          setProfile(p as ProfileView);
          setDisplayName(p.display_name ?? '');
          setBio(p.bio ?? '');
        }
        const { data: x } = await supabase
          .from('profile_extras')
          .select('gender, age, zodiac, show_gender, show_age, show_zodiac')
          .eq('profile_id', id)
          .maybeSingle();
        if (x) {
          setGender(x.gender ?? '');
          setAge(x.age != null ? String(x.age) : '');
          setZodiac(x.zodiac ?? '');
          setShowGender(!!x.show_gender);
          setShowAge(!!x.show_age);
          setShowZodiac(!!x.show_zodiac);
        }
      }
      setLoaded(true);
    })();
  }, []);

  const ageNum = age.trim() === '' ? null : Number(age);
  const ageOk = ageNum === null || (Number.isInteger(ageNum) && ageNum >= 5 && ageNum <= 120);

  async function save() {
    if (!userId) return;
    if (!ageOk) return setStatus('Age must be a whole number from 5 to 120.');
    setBusy(true);
    setStatus('');
    const { error: e1 } = await supabase
      .from('profiles')
      .update({ display_name: displayName.trim() || null, bio: bio.trim() || null })
      .eq('id', userId);
    const { error: e2 } = await supabase.from('profile_extras').upsert({
      profile_id: userId,
      gender: gender.trim() || null,
      age: ageNum,
      zodiac: zodiac || null,
      show_gender: showGender,
      show_age: showAge,
      show_zodiac: showZodiac,
      updated_at: new Date().toISOString(),
    });
    setBusy(false);
    const err = e1 ?? e2;
    if (err) return setStatus(err.message);
    toast('Profile saved!');
  }

  async function upload(kind: Kind, file: File | undefined) {
    if (!userId || !profile || !file) return;
    const ext = IMAGE_TYPES[file.type];
    if (!ext) return setStatus('Please choose a JPEG, PNG or WebP picture.');
    if (file.size > MAX_BYTES) return setStatus('That picture is over 2 MB. Please choose a smaller one.');
    setBusy(true);
    setStatus('');
    const col = kind === 'avatar' ? 'avatar_path' : 'banner_path';
    const path = `${userId}/${kind}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('profile-images').upload(path, file, { contentType: file.type, cacheControl: '3600' });
    if (error) {
      setBusy(false);
      return setStatus(error.message);
    }
    const old = profile[col];
    const { error: e2 } = await supabase.from('profiles').update({ [col]: path }).eq('id', userId);
    if (e2) {
      await supabase.storage.from('profile-images').remove([path]);
      setBusy(false);
      return setStatus(e2.message);
    }
    if (old) await supabase.storage.from('profile-images').remove([old]);
    setProfile({ ...profile, [col]: path });
    setBusy(false);
    toast(kind === 'avatar' ? 'Profile picture updated!' : 'Banner updated!');
  }

  async function removeImage(kind: Kind) {
    if (!userId || !profile) return;
    const col = kind === 'avatar' ? 'avatar_path' : 'banner_path';
    const old = profile[col];
    if (!old) return;
    setBusy(true);
    const { error } = await supabase.from('profiles').update({ [col]: null }).eq('id', userId);
    if (error) {
      setBusy(false);
      return setStatus(error.message);
    }
    await supabase.storage.from('profile-images').remove([old]);
    setProfile({ ...profile, [col]: null });
    setBusy(false);
    toast(kind === 'avatar' ? 'Profile picture removed' : 'Banner removed');
  }

  if (!loaded) return <p>Loading...</p>;
  if (!userId) return <p>Please <Link href="/login" className="underline">log in</Link> to edit your profile.</p>;
  if (!profile) return <p>We could not find a StudySpot profile for this account yet.</p>;

  const previewProfile: ProfileView = { ...profile, display_name: displayName.trim() || null, bio: bio.trim() || null };
  const previewExtras: ExtrasView = {
    gender: showGender && gender.trim() ? gender.trim() : null,
    age: showAge && ageOk ? ageNum : null,
    zodiac: showZodiac && zodiac ? zodiac : null,
  };

  const fileButton = 'cursor-pointer rounded border px-3 py-1 text-sm focus-within:ring-2 focus-within:ring-indigo-400';

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Your profile</h1>

      <div className="space-y-1">
        <p className="text-xs uppercase text-stone-500">This is how other members see you</p>
        <ProfileHeader profile={previewProfile} extras={previewExtras} />
      </div>

      <section className="space-y-3 rounded border bg-white p-4">
        <h2 className="font-semibold">Pictures</h2>
        <p className="text-xs text-stone-500">JPEG, PNG or WebP, up to 2 MB. Only signed-in StudySpot members can see your pictures.</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className={fileButton}>
            Change profile picture
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className="sr-only" onChange={(e) => { void upload('avatar', e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          {profile.avatar_path && <button type="button" disabled={busy} onClick={() => removeImage('avatar')} className="rounded border px-3 py-1 text-sm">Remove picture</button>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className={fileButton}>
            Change banner
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className="sr-only" onChange={(e) => { void upload('banner', e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          {profile.banner_path && <button type="button" disabled={busy} onClick={() => removeImage('banner')} className="rounded border px-3 py-1 text-sm">Remove banner</button>}
        </div>
      </section>

      <section className="space-y-3 rounded border bg-white p-4">
        <h2 className="font-semibold">About you</h2>
        <label className="block text-sm">Display name
          <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={40} className="mt-1 w-full rounded border p-2" />
        </label>
        <label className="block text-sm">Bio
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} rows={4} className="mt-1 w-full rounded border p-2" />
          <span className="text-xs text-stone-500">{bio.length}/500</span>
        </label>

        <p className="text-xs text-stone-500">Gender, age and zodiac are optional. Nobody else can see them unless you switch on Show on my profile.</p>

        <div className="space-y-1">
          <label className="block text-sm">Gender
            <input list="gender-options" value={gender} onChange={(e) => setGender(e.target.value)} maxLength={40} className="mt-1 w-full rounded border p-2" />
            <datalist id="gender-options">{GENDERS.map((g) => <option key={g} value={g} />)}</datalist>
          </label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showGender} onChange={(e) => setShowGender(e.target.checked)} /> Show on my profile</label>
        </div>

        <div className="space-y-1">
          <label className="block text-sm">Age
            <input inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/[^0-9]/g, ''))} maxLength={3} className="mt-1 w-24 rounded border p-2" />
          </label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showAge} onChange={(e) => setShowAge(e.target.checked)} /> Show on my profile</label>
        </div>

        <div className="space-y-1">
          <label className="block text-sm">Zodiac sign
            <select value={zodiac} onChange={(e) => setZodiac(e.target.value)} className="mt-1 block rounded border p-2">
              <option value="">Not set</option>
              {ZODIAC.map((z) => <option key={z} value={z}>{z}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showZodiac} onChange={(e) => setShowZodiac(e.target.checked)} /> Show on my profile</label>
        </div>

        <button type="button" disabled={busy} onClick={save} className="rounded-lg bg-indigo-600 px-4 py-2 text-white disabled:opacity-50">Save profile details</button>
        {status && <p role="status" className="text-sm">{status}</p>}
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Your page</h2>
        <p className="text-stone-600">Add anything else you want. Type / to add blocks, and choose who sees each one.</p>
        <BlockEditor userId={userId} />
      </section>
    </div>
  );
}
