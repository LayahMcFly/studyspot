import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'StudySpot',
  description: 'Learn together. Share notes, ask questions, and tutor each other.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main className="mx-auto max-w-3xl p-6">{children}</main>
      </body>
    </html>
  );
}
