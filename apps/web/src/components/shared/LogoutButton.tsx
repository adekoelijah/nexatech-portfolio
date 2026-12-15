'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';

export function LogoutButton() {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');

  async function logout() {
    setState('busy');
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
      // A full navigation discards everything cached for the signed-in user.
      window.location.assign('/');
    } catch {
      setState('failed');
    }
  }

  return (
    <div>
      <Button variant="secondary" onClick={logout} disabled={state === 'busy'} block>
        {state === 'busy' ? 'Signing out…' : 'Sign out'}
      </Button>
      {state === 'failed' && (
        <p role="alert" className="mt-1 text-sm text-danger">
          Could not sign out. Please try again.
        </p>
      )}
    </div>
  );
}
