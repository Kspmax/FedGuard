'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const consent = localStorage.getItem('hfn_cookie_consent');
      if (!consent) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  const accept = () => {
    localStorage.setItem('hfn_cookie_consent', JSON.stringify({ accepted: true, ts: Date.now() }));
    setVisible(false);
  };

  const decline = () => {
    localStorage.setItem('hfn_cookie_consent', JSON.stringify({ accepted: false, ts: Date.now() }));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      aria-live="polite"
      className="fixed right-4 bottom-4 left-4 z-50 mx-auto max-w-3xl rounded-xl border bg-card p-4 text-card-foreground shadow-xl"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-xs leading-relaxed text-muted-foreground">
          HealthFedNet uses essential session cookies for secure authentication and anonymous analytics to improve our federated learning portal.{' '}
          <Link href="/cookies" className="font-medium text-foreground underline">
            Cookie Policy
          </Link>
        </p>

        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" size="xs" onClick={decline} id="cookie-decline">
            Decline
          </Button>
          <Button variant="default" size="xs" onClick={accept} id="cookie-accept">
            Accept All
          </Button>
        </div>
      </div>
    </div>
  );
}
