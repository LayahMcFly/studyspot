import './globals.css';
import 'katex/dist/katex.min.css';
import type { ReactNode } from 'react';
import NavBar from '@/components/NavBar';
import BottomNav from '@/components/BottomNav';
import ThemeSync from '@/components/ThemeSync';
import { ToastProvider } from '@/components/Toast';

export const metadata = {
  title: 'StudySpot',
  description: 'Learn together. Share notes, ask questions, and tutor each other.',
};

const APP_VERSION = '0.9.0';

const THEME_SCRIPT = `(function(){try{var m=localStorage.getItem('studyspot-theme');var d=m==='dark'||((m===null||m==='system')&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  const commit = (process.env.VERCEL_GIT_COMMIT_SHA ?? 'local').slice(0, 7);
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ToastProvider>
          <ThemeSync />
          <NavBar />
          <main className="mx-auto max-w-3xl p-6">{children}</main>
          <footer className="mx-auto max-w-3xl px-6 pb-24 text-center text-xs text-gray-500">
            StudySpot v{APP_VERSION} &middot; build {commit}
          </footer>
          <BottomNav />
        </ToastProvider>
      </body>
    </html>
  );
}
