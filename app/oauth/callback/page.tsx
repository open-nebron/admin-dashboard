'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { adminApi } from '@/lib/admin-api';

export default function AdminOAuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    (async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const oauthError = params.get('error_description') || params.get('error');
        if (oauthError) throw new Error(oauthError);

        const code = params.get('code');
        const state = params.get('state');
        const savedState = sessionStorage.getItem('nebron_admin_oauth_state');
        const codeVerifier = sessionStorage.getItem('nebron_admin_oauth_verifier') || '';
        const redirectUri =
          sessionStorage.getItem('nebron_admin_oauth_redirect') ||
          `${window.location.origin}/oauth/callback`;

        sessionStorage.removeItem('nebron_admin_oauth_state');
        sessionStorage.removeItem('nebron_admin_oauth_verifier');
        sessionStorage.removeItem('nebron_admin_oauth_redirect');

        if (!code) throw new Error('Missing authorization code from Zenuxs.');
        if (savedState && state !== savedState) {
          throw new Error('Invalid OAuth state. Please try signing in again.');
        }

        await adminApi.exchangeZenuxsCode({ code, codeVerifier, redirectUri });
        router.replace('/');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Admin authentication failed');
      }
    })();
  }, [router]);

  return (
    <div className="min-h-screen bg-[#060608] text-zinc-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#0c0c10] p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30">
          <ShieldCheck className="h-6 w-6 text-indigo-400" />
        </div>
        <h1 className="text-lg font-semibold">
          {error ? 'Access denied' : 'Verifying admin credentials…'}
        </h1>
        {error ? (
          <>
            <p className="text-xs text-rose-300 leading-relaxed">{error}</p>
            <button
              type="button"
              onClick={() => router.replace('/')}
              className="w-full rounded-lg bg-zinc-800 hover:bg-zinc-700 px-4 py-2 text-xs font-semibold text-white transition-colors"
            >
              Back to Sign In
            </button>
          </>
        ) : (
          <p className="text-xs text-zinc-400">Completing Zenuxs OAuth verification…</p>
        )}
      </div>
    </div>
  );
}
