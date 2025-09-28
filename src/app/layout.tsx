'use client';

import { useEffect } from 'react';

import { ReactNode } from 'react';

export default function RootLayout({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Auto-start sync when app loads
    const startAutoSync = async () => {
      try {
        await fetch('/api/sync-control', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'start' }),
        });
      } catch (error) {
        console.error('Failed to start sync:', error);
      }
    };

    startAutoSync();
  }, []);

  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}