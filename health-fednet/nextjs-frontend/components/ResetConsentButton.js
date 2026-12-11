'use client';

import { Button } from '@/components/ui/Button';

export default function ResetConsentButton() {
  const handleReset = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('hfn_cookie_consent');
      window.location.reload();
    }
  };

  return (
    <Button variant="default" size="sm" onClick={handleReset} id="reset-consent">
      Reset Cookie Consent
    </Button>
  );
}
