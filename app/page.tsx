import { getAuthenticatedUser, signInPath } from './identity';
import { redirect } from 'next/navigation';
import { PilotApp } from './pilot-app';
import { PublicSite } from './public-site';
export const dynamic = 'force-dynamic';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  if (!query.mode) return <PublicSite />;
  if (!(await getAuthenticatedUser()))
    redirect(
      signInPath(
        '/?' +
          new URLSearchParams(
            Object.entries(query).filter(
              (entry): entry is [string, string] =>
                typeof entry[1] === 'string',
            ),
          ).toString(),
      ),
    );
  return <PilotApp />;
}
