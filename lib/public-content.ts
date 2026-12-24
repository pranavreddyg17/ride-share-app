export const faqs = [
  {
    q: 'What is KineticYouth?',
    a: 'KineticYouth connects families, approved student volunteer drivers, and community organizations so transportation can be part of the path to opportunity. This is a coordinator-led pilot in North Texas.',
  },
  {
    q: 'Do I need to download an app?',
    a: 'No. Open the website on your phone, sign in, and use the web app in your browser. Pilot accounts are approved by a coordinator.',
  },
  {
    q: 'How do I request a ride?',
    a: 'Ask to join as a parent or guardian through Contact. Once a coordinator has registered your family and consent, sign in to choose an approved pickup point, destination, time, and activity.',
  },
  {
    q: 'Who can become a volunteer driver?',
    a: 'Drivers must complete the coordinator’s review of their license and passenger restrictions, current insurance, consent, screening, and orientation. A human coordinator decides who is approved.',
  },
  {
    q: 'How does Double-Lock work?',
    a: 'Key 1 is a short-lived pickup code shown only to the guardian. The assigned driver enters it to start the ride. At the destination, approved organization staff confirm the student is with them and receive Key 2. The driver enters that key to complete the handoff. Both checks are recorded.',
  },
  {
    q: 'Can parents see ride progress?',
    a: 'Parents can see the ride status and the assigned driver’s foreground location during an active ride. Browser GPS may pause when a phone is locked or the app is in the background. Stale location is labeled.',
  },
  {
    q: 'Where do pickups and drop-offs happen?',
    a: 'Rides use public meeting points reviewed by the coordinator, such as an organization entrance or school pickup area. A receiving organization must have approved staff access before the pilot can complete a Double-Lock handoff there.',
  },
  {
    q: 'Can drivers earn volunteer service hours?',
    a: 'The app suggests time from arrival at pickup through drop-off, including waiting. A coordinator reviews the record before hours count toward the approved total. Drivers can export their service records; each school decides what it accepts.',
  },
  {
    q: 'How can my organization get involved?',
    a: 'Use Contact to introduce your organization and programs. The coordinator reviews your public meeting point and grants staff access. Approved staff see expected students for their location and handle Key 2 at arrival.',
  },
  {
    q: 'How can I donate?',
    a: 'Online giving is being set up. Once a verified Zeffy or Stripe checkout is connected, the Donate page will link directly to that provider. KineticYouth does not collect card numbers on this site.',
  },
];
export const publicPages = [
  'how-it-works',
  'safety',
  'about',
  'faq',
  'contact',
  'donate',
  'privacy',
];
export function safeDonationUrl(value?: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      [
        'zeffy.com',
        'www.zeffy.com',
        'buy.stripe.com',
        'donate.stripe.com',
      ].includes(url.hostname)
      ? url.href
      : null;
  } catch {
    return null;
  }
}
