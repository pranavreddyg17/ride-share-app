'use client';
import { useState } from 'react';
import { Mail, Check, ShieldCheck } from 'lucide-react';
export function EmailSignIn({
  returnTo,
  configured,
  error,
}: {
  returnTo: string;
  configured: boolean;
  error?: string;
}) {
  const [email, setEmail] = useState(''),
    [busy, setBusy] = useState(false),
    [sent, setSent] = useState(false),
    [message, setMessage] = useState('');
  return (
    <div className="email-login">
      <span className="email-login-eyebrow">YOUR COMMUNITY. YOUR ACCOUNT.</span>
      <h1>
        A little closer
        <br />
        to getting there.
      </h1>
      <p>
        Sign in to KineticYouth with your email.
        <br />
        We’ll send a secure link to your inbox.
      </p>
      {sent ? (
        <section className="email-login-sent" role="status">
          <span>
            <Check size={23} />
          </span>
          <h2>Check your inbox.</h2>
          <p>
            Use the sign-in link sent to <strong>{email}</strong>. Open it in
            this browser to continue.
          </p>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setMessage('');
            }}
          >
            Use a different email
          </button>
        </section>
      ) : (
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (busy) return;
            setBusy(true);
            setMessage('');
            try {
              const response = await fetch('/auth/email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, returnTo }),
              });
              const result = (await response.json()) as { error?: string };
              if (!response.ok)
                throw new Error(
                  result.error ?? 'Unable to send a link. Please try again.',
                );
              setSent(true);
            } catch (error) {
              setMessage((error as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label htmlFor="signin-email">Email address</label>
          <input
            id="signin-email"
            type="email"
            required
            autoComplete="email"
            maxLength={200}
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <button
            type="submit"
            className="btn primary"
            disabled={busy || !configured}
          >
            <Mail size={18} />
            {busy ? 'Sending your link…' : 'Email me a sign-in link'}
          </button>
        </form>
      )}
      {(message || error) && (
        <p className="email-login-error" role="alert">
          {message ||
            (error === 'expired'
              ? 'That sign-in link expired or was opened in a different browser. Request a new link to continue.'
              : 'We couldn’t complete sign-in. Please try again.')}
        </p>
      )}
      {!configured && (
        <p className="email-login-setup">
          Email sign-in will open soon. You can{' '}
          <a href="/contact">register your interest</a> while we prepare the
          pilot.
        </p>
      )}
      <div className="email-login-note">
        <ShieldCheck size={20} />
        <p>
          Parents, drivers, and organization staff use the email approved by
          their coordinator. New here?{' '}
          <a href="/contact">Request pilot access</a>.
        </p>
      </div>
      <p className="email-login-privacy">
        By requesting a link, you agree to receive this sign-in email. See our{' '}
        <a href="/privacy">privacy notice</a>.
      </p>
    </div>
  );
}
export function EmailSignOut() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  return (
    <>
      <button
        className="btn"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            const response = await fetch('/auth/sign-out', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: '{}',
            });
            if (!response.ok)
              throw new Error('We couldn’t sign you out. Please try again.');
            location.assign('/login');
          } catch (error) {
            setError((error as Error).message);
            setBusy(false);
          }
        }}
      >
        {busy ? 'Signing out…' : 'Sign out'}
      </button>
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
    </>
  );
}
