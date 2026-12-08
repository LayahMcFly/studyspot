'use client';

import { useEffect } from 'react';
import { applyTheme, getStoredTheme } from '@/lib/theme';

export default function ThemeSync() {
  useEffect(() => {
    applyTheme(getStoredTheme());
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (getStoredTheme() === 'system') applyTheme('system');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return null;
}
