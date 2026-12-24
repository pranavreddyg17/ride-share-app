import { getAuthenticatedUser, signInPath } from '../identity';
import { redirect } from 'next/navigation';
import { PilotApp } from '../pilot-app';
import { PublicSite } from '../public-site';
import { publicPages, safeDonationUrl } from '@/lib/public-content';
import { env } from 'cloudflare:workers';
import { notFound } from 'next/navigation';
export const dynamic = 'force-dynamic';
export async function generateMetadata({
  params,
}: {
  params: Promise<{ view: string[] }>;
}) {
  const { view } = await params;
  const names: Record<string, string> = {
    'how-it-works': 'How it works',
    safety: 'Our safety approach',
    about: 'Our story',
    faq: 'Frequently asked questions',
    contact: 'Get involved',
    donate: 'Support the mission',
    privacy: 'Privacy notice',
  };
  return {
    title: names[view[0]]
      ? `${names[view[0]]} | KineticYouth`
      : 'KineticYouth | Pilot workspace',
    description:
      'Community transportation connecting families, approved student volunteer drivers, and local organizations in North Texas.',
  };
}
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ view: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { view } = await params;
  const query = await searchParams;
  if (view.length === 1 && publicPages.includes(view[0]) && !query.mode)
    return (
      <PublicSite
        page={view[0]}
        donationUrl={safeDonationUrl(env.KY_DONATION_URL)}
      />
    );
  if (
    ![
      'overview',
      'rides',
      'hours',
      'safety',
      'drivers',
      'families',
      'anchors',
      'settings',
      'availability',
      'profile',
      'family',
      'reports',
      'audit',
    ].includes(view[0])
  )
    notFound();
  if (!(await getAuthenticatedUser()))
    redirect(
      signInPath(
        '/' +
          view.map(encodeURIComponent).join('/') +
          '?' +
          new URLSearchParams(
            Object.entries(query).filter(
              (entry): entry is [string, string] =>
                typeof entry[1] === 'string',
            ),
          ).toString(),
      ),
    );
  return (
    <PilotApp
      initialPage={view[0]}
      initialRide={view[0] === 'rides' ? view[1] : undefined}
    />
  );
}
