import { getAuthenticatedUser, signInPath, signOutPath } from '../identity';
import { Brand } from '../shell';
import { ArrowRight } from 'lucide-react';
import { emailAuthEnabled, emailSignInReady } from '@/lib/email-auth';
import { safeAuthReturn } from '@/lib/email-auth-policy';
import { EmailSignIn, EmailSignOut } from './email-form';
import './email.css';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Sign in | KineticYouth',
  robots: { index: false, follow: false },
};
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await getAuthenticatedUser();
  const query = await searchParams;
  if (emailAuthEnabled())
    return (
      <main className="login-v2 email-mode">
        <section className="login-visual">
          <Brand />
          <img
            src="/vehicle-render.png"
            width={1536}
            height={1024}
            alt="A compact car on a route toward a destination"
          />
          <div className="login-caption">
            <span>Opportunity in motion</span>
            <span>KineticYouth</span>
          </div>
        </section>
        <section className="login-panel">
          <a href="/" className="text-link">
            KineticYouth website
          </a>
          {user ? (
            <div className="email-account">
              <span className="email-login-eyebrow">WELCOME BACK</span>
              <h1>
                Your next ride
                <br />
                starts here.
              </h1>
              <p>
                Open your pilot workspace to coordinate rides and handoffs. Live
                access is approved by your coordinator.
              </p>
              <a href={safeAuthReturn(query.return_to)} className="btn primary">
                Open pilot workspace
              </a>
              <a href="/?mode=practice&viewAs=family" className="btn">
                Explore practice workspace
              </a>
              <p className="email-user-address">{user.email}</p>
              <EmailSignOut />
            </div>
          ) : (
            <EmailSignIn
              returnTo={safeAuthReturn(query.return_to)}
              configured={emailSignInReady()}
              error={query.error}
            />
          )}
        </section>
      </main>
    );
  return (
    <main className="login-v2">
      <section className="login-visual">
        <Brand />
        {/* Static local artwork; not an interactive or tracked vehicle. */}
        {/* eslint-disable-next-line next/no-img-element */}
        <img
          src="/vehicle-render.png"
          width={1536}
          height={1024}
          alt="Black compact car and a pickup marker on a route platform"
        />
        <div className="login-caption">
          <span>North Texas</span>
          <span>Community transportation</span>
        </div>
      </section>
      <section className="login-panel">
        <a href="/" className="text-link" style={{ marginBottom: 24 }}>
          KineticYouth website
        </a>
        <h1>{user ? 'Your account' : 'Sign in'}</h1>
        <p>
          Rides, driver schedules, and service records.
          <br />
          Sign in with the email approved by your coordinator.
        </p>
        <a
          className="btn primary"
          target="_top"
          href={user ? '/?mode=pilot' : signInPath('/?mode=pilot')}
        >
          {user ? 'Open pilot workspace' : 'Continue to sign in'}
          <ArrowRight size={18} />
        </a>
        <a
          className="btn"
          target="_top"
          href={
            user
              ? '/?mode=practice&viewAs=admin'
              : signInPath('/?mode=practice&viewAs=admin')
          }
        >
          Open practice workspace
          <ArrowRight size={18} />
        </a>
        <p className="account-note">
          Coordinator, driver, family, and organization access is assigned by
          the coordinator. Practice uses sample records.
        </p>
        {user && (
          <p className="account-note">
            {user.email}
            <br />
            {/* eslint-disable-next-line next/no-html-link-for-pages */}
            <a href={signOutPath('/login')} target="_top">
              Sign out
            </a>
          </p>
        )}
      </section>
    </main>
  );
}
