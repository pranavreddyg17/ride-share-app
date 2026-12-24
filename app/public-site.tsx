'use client';
import { useState, useEffect } from 'react';
import {
  CarFront,
  ShieldCheck,
  Heart,
  GraduationCap,
  MapPin,
  KeyRound,
  Users,
  Building2,
  Menu,
  X,
  MessageCircle,
  Check,
  Smartphone,
  ChevronDown,
} from 'lucide-react';
import { faqs } from '@/lib/public-content';
import './public.css';

const links = [
  { path: '/how-it-works', label: 'How it works' },
  { path: '/safety', label: 'Safety' },
  { path: '/about', label: 'Our story' },
  { path: '/faq', label: 'FAQ' },
  { path: '/contact', label: 'Contact' },
];
const roles = [
  {
    name: 'For families',
    icon: Users,
    text: 'One less barrier between your student and what comes next.',
    detail:
      'Request a ride, meet your approved driver, and follow the journey.',
    action: 'Find a ride',
    role: 'family',
  },
  {
    name: 'For student drivers',
    icon: CarFront,
    text: 'Turn a little of your time into a lot of possibility.',
    detail:
      'Set your availability, accept a ride, and keep a record of your service.',
    action: 'Become a driver',
    role: 'driver',
  },
  {
    name: 'For organizations',
    icon: Building2,
    text: 'Help students arrive ready to be part of something.',
    detail: 'See expected students and confirm a safe arrival with Key 2.',
    action: 'Partner with us',
    role: 'organization',
  },
];
function Logo() {
  return (
    <a className="ky-logo" href="/" aria-label="KineticYouth home">
      <span className="ky-symbol">
        <CarFront size={23} />
      </span>
      <span>
        Kinetic<span>Youth</span>
        <small>OPPORTUNITY IN MOTION</small>
      </span>
    </a>
  );
}
function FAQList({ short = false }: { short?: boolean }) {
  return (
    <div className="ky-faq-list">
      {faqs.slice(0, short ? 5 : undefined).map((f) => (
        <details key={f.q}>
          <summary>
            {f.q}
            <ChevronDown size={19} />
          </summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
function ContactForm() {
  const [interest, setInterest] = useState('family');
  useEffect(() => {
    const selected = new URLSearchParams(location.search).get('interest');
    if (
      selected &&
      ['family', 'driver', 'organization', 'donor'].includes(selected)
    )
      setInterest(selected);
  }, []);
  const [status, setStatus] = useState(''),
    [busy, setBusy] = useState(false),
    [sent, setSent] = useState(false);
  return sent ? (
    <div className="ky-form-success" role="status">
      <Check size={34} />
      <h2>You’re on our radar.</h2>
      <p>
        Your message is saved for the coordinator to review. Please wait for a
        reply before making any ride arrangements.
      </p>
      <a href="/" className="ky-button">
        Back to home
      </a>
    </div>
  ) : (
    <form
      className="ky-contact-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const form = event.currentTarget;
        const data = Object.fromEntries(new FormData(form));
        setBusy(true);
        setStatus('');
        try {
          const response = await fetch('/api/inquiries', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          });
          const result = (await response.json()) as { error?: string };
          if (!response.ok)
            throw new Error(
              result.error || 'Unable to send. Please try again.',
            );
          setSent(true);
        } catch (error) {
          setStatus((error as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Your name
        <input
          name="name"
          required
          minLength={2}
          maxLength={100}
          autoComplete="name"
        />
      </label>
      <label>
        Email address
        <input
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
        />
      </label>
      <label>
        I’m interested as a
        <select
          name="role"
          value={interest}
          onChange={(event) => setInterest(event.target.value)}
        >
          <option value="family">Parent or guardian</option>
          <option value="driver">Volunteer driver</option>
          <option value="organization">Organization</option>
          <option value="donor">Donor or supporter</option>
        </select>
      </label>
      <label>
        Your message
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={1500}
          rows={5}
          placeholder="Tell us how you’d like to get involved. Please leave out student names, addresses, and medical information."
        />
      </label>
      <label className="ky-honey" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="ky-small">
        Your contact details are saved for the coordinator. See our{' '}
        <a href="/privacy">privacy notice</a>. This form is for adults and
        prospective volunteers; it does not book a ride.
      </p>
      {status && (
        <p className="ky-form-error" role="alert">
          {status}
        </p>
      )}
      <button className="ky-button" disabled={busy}>
        {busy ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
function Assistant() {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(''),
    [result, setResult] = useState<(typeof faqs)[number] | null>(null);
  return (
    <div className="ky-assistant">
      {open && (
        <section className="ky-assistant-panel" aria-label="FAQ helper">
          <div className="ky-assistant-title">
            <div>
              <strong>A little help getting there.</strong>
              <small>Answers from our FAQs</small>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close FAQ helper"
            >
              <X size={19} />
            </button>
          </div>
          <p>
            Ask about rides, safety, service hours, or joining the pilot. Please
            don’t share personal information.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const words = query.toLowerCase().match(/[a-z]{3,}/g) ?? [];
              const matches = faqs
                .map((f) => ({
                  f,
                  score: words.reduce(
                    (n, w) =>
                      n +
                      (f.q.toLowerCase().includes(w)
                        ? 3
                        : f.a.toLowerCase().includes(w)
                          ? 1
                          : 0),
                    0,
                  ),
                }))
                .sort((a, b) => b.score - a.score);
              setResult(
                matches[0]?.score
                  ? matches[0].f
                  : {
                      q: 'Let’s ask a person.',
                      a: 'I couldn’t find that in the FAQs. Use Contact to reach the coordinator. This helper cannot book rides, approve drivers, or handle emergencies.',
                    },
              );
            }}
          >
            <label htmlFor="faq-question" className="ky-sr">
              Your question
            </label>
            <input
              id="faq-question"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={200}
              placeholder="How does pickup work?"
              required
            />
            <button className="ky-button">Find an answer</button>
          </form>
          {result && (
            <div className="ky-assistant-answer" aria-live="polite">
              <strong>{result.q}</strong>
              <p>{result.a}</p>
            </div>
          )}
          <a href="/faq">Read all FAQs</a>
          <small>Search-based helper. Human coordinators make decisions.</small>
        </section>
      )}
      <button
        className="ky-help-toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <MessageCircle size={19} />
        {open ? 'Close' : 'Questions?'}
      </button>
    </div>
  );
}
function Steps() {
  return (
    <div className="ky-steps">
      {[
        {
          icon: Smartphone,
          title: 'Make the plan.',
          text: 'A parent requests a ride between approved public meeting points. A coordinator matches an approved driver.',
        },
        {
          icon: KeyRound,
          title: 'Check in. Key 1.',
          text: 'The guardian shares a one-time pickup key with the assigned driver. The ride starts only after it is verified.',
        },
        {
          icon: ShieldCheck,
          title: 'Arrive. Key 2.',
          text: 'Receiving staff confirm the student is with them and release the second key. The driver verifies it to close the ride.',
        },
      ].map((s, i) => (
        <article key={s.title}>
          <span className="ky-step-icon">
            <s.icon size={26} />
          </span>
          <span className="ky-eyebrow">
            {['BEFORE THE RIDE', 'AT PICKUP', 'AT ARRIVAL'][i]}
          </span>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </article>
      ))}
    </div>
  );
}
function Home() {
  return (
    <>
      <section className="ky-hero ky-wrap">
        <div className="ky-hero-copy">
          <span className="ky-eyebrow">
            <span className="ky-pill-icon">
              <MapPin size={14} />
            </span>{' '}
            COMMUNITY POWERED. STUDENT FOCUSED.
          </span>
          <h1>
            Every student deserves a ride to their <em>future.</em>
          </h1>
          <p>
            A practice. A tutoring session. A first opportunity. We’re bringing
            families, student drivers, and local organizations together to help
            young people get there.
          </p>
          <div className="ky-actions">
            <a className="ky-button" href="/contact?interest=family">
              Find your way with us
            </a>
            <a className="ky-button ky-secondary" href="/how-it-works">
              See how it works
            </a>
          </div>
          <div className="ky-hero-foot">
            <ShieldCheck size={18} />
            <span>Human-approved drivers. Two verified handoffs.</span>
          </div>
        </div>
        <div className="ky-hero-art">
          <div className="ky-art-label">
            <span className="ky-mini-icon">
              <GraduationCap size={21} />
            </span>
            <div>
              A little closer to
              <br />
              <strong>what’s possible.</strong>
            </div>
          </div>
          <img
            src="/vehicle-render.png"
            width={1536}
            height={1024}
            alt="A compact car on a curved route toward a destination marker"
            fetchPriority="high"
          />
          <div className="ky-trip-note">
            <span className="ky-trip-line" />
            <span>
              From <strong>“How will I get there?”</strong>
              <br />
              to <strong>“I’ll be there.”</strong>
            </span>
            <Heart size={22} />
          </div>
          <span className="ky-art-caption">
            MORE THAN A RIDE. A WAY FORWARD.
          </span>
        </div>
      </section>
      <div className="ky-principles">
        <div className="ky-wrap">
          {[
            { icon: Users, text: 'Built by community' },
            { icon: KeyRound, text: 'Double-Lock handoffs' },
            { icon: Smartphone, text: 'Works in your browser' },
            { icon: Heart, text: 'Driven by purpose' },
          ].map((p) => (
            <span key={p.text}>
              <p.icon size={21} />
              {p.text}
            </span>
          ))}
        </div>
      </div>
      <section className="ky-section ky-wrap ky-problem">
        <div>
          <span className="ky-eyebrow">
            THE DISTANCE ISN’T ALWAYS THE PROBLEM
          </span>
          <h2>
            Opportunity shouldn’t
            <br />
            depend on a ride.
          </h2>
        </div>
        <div>
          <p className="ky-lead">
            When a family’s schedule and a student’s opportunity don’t line up,
            something important can get left behind.
          </p>
          <p>
            KineticYouth is building a local network of volunteers to help close
            that gap. Because showing up can change what happens next.
          </p>
          <a href="/about" className="ky-text-link">
            Meet the idea behind KineticYouth
          </a>
        </div>
      </section>
      <section className="ky-section ky-soft">
        <div className="ky-wrap">
          <div className="ky-section-intro">
            <div>
              <span className="ky-eyebrow">
                A CLEAR PATH, FROM START TO FINISH
              </span>
              <h2>
                Three steps.
                <br />A world of possibility.
              </h2>
            </div>
            <p>
              Simple for families. Clear for drivers.
              <br />
              Connected at every handoff.
            </p>
          </div>
          <Steps />
          <a className="ky-text-link" href="/how-it-works">
            Walk through a ride
          </a>
        </div>
      </section>
      <section className="ky-section ky-wrap">
        <div className="ky-safety-feature">
          <div className="ky-lock-visual">
            <span className="ky-eyebrow">THE DOUBLE-LOCK PROMISE</span>
            <div className="ky-key-pair">
              <div>
                <KeyRound size={31} />
                <strong>Key 1</strong>
                <span>Parent to driver</span>
              </div>
              <div className="ky-key-connector" />
              <div>
                <ShieldCheck size={31} />
                <strong>Key 2</strong>
                <span>Organization to driver</span>
              </div>
            </div>
            <p>
              Two moments of verification.
              <br />
              One connected journey.
            </p>
          </div>
          <div>
            <span className="ky-eyebrow">CARE IS PART OF THE ROUTE</span>
            <h2>
              Trust is built
              <br />
              into the handoff.
            </h2>
            <p>
              People make the decisions. The app makes sure each safety step is
              recorded: reviewed drivers, guardian consent, approved public
              meeting points, and two one-time keys.
            </p>
            <a className="ky-button ky-secondary" href="/safety">
              Explore our safety approach
            </a>
          </div>
        </div>
      </section>
      <section className="ky-section ky-wrap">
        <div className="ky-section-intro">
          <div>
            <span className="ky-eyebrow">THERE’S A PLACE FOR YOU HERE</span>
            <h2>
              Different seats.
              <br />
              The same direction.
            </h2>
          </div>
          <p>
            A community works when
            <br />
            we all bring something.
          </p>
        </div>
        <div className="ky-role-grid">
          {roles.map((r) => (
            <article key={r.name}>
              <r.icon size={28} />
              <h3>{r.name}</h3>
              <p className="ky-role-tagline">{r.text}</p>
              <p>{r.detail}</p>
              <a href={'/contact?interest=' + r.role} className="ky-text-link">
                {r.action}
              </a>
            </article>
          ))}
        </div>
      </section>
      <section className="ky-section ky-story">
        <div className="ky-wrap">
          <span className="ky-eyebrow">YOUNG PEOPLE. SHARED PURPOSE.</span>
          <h2>
            What if the way forward
            <br />
            started with each other?
          </h2>
          <p>
            KineticYouth began with a simple idea: connect people who can offer
            a ride with students who need a way to participate. We’re starting
            small, listening closely, and building with our community.
          </p>
          <a href="/about" className="ky-button ky-secondary">
            Our story
          </a>
          <span className="ky-story-word" aria-hidden="true">
            together.
          </span>
        </div>
      </section>
      <section className="ky-section ky-wrap ky-faq-section">
        <div>
          <span className="ky-eyebrow">GOOD QUESTIONS. CLEAR ANSWERS.</span>
          <h2>
            A few things
            <br />
            you might wonder.
          </h2>
          <a href="/faq" className="ky-text-link">
            All your questions, answered
          </a>
        </div>
        <FAQList short />
      </section>
      <section className="ky-wrap ky-giving">
        <div>
          <Heart size={30} />
          <span className="ky-eyebrow">HELP MOVE POSSIBILITY FORWARD</span>
          <h2>
            A little support.
            <br />A longer way to go.
          </h2>
          <p>
            Help build a community where getting there is one less thing
            standing in a student’s way.
          </p>
        </div>
        <a className="ky-button" href="/donate">
          Support the mission
        </a>
      </section>
    </>
  );
}
const titles: Record<string, { eyebrow: string; title: string; text: string }> =
  {
    'how-it-works': {
      eyebrow: 'FROM A REQUEST TO A SAFE ARRIVAL',
      title: 'A little coordination.\nA lot of possibility.',
      text: 'One mobile website connects the parent, driver, receiving organization, and coordinator. No app-store download needed.',
    },
    safety: {
      eyebrow: 'CARE AT EVERY TURN',
      title: 'Safety is part\nof every step.',
      text: 'The Double-Lock flow keeps a human at both ends of a ride, with clear checks and an auditable record.',
    },
    about: {
      eyebrow: 'OUR REASON TO GET MOVING',
      title: 'Big futures start\nwith showing up.',
      text: 'KineticYouth is a community transportation initiative built around one belief: a missing ride shouldn’t mean a missed opportunity.',
    },
    faq: {
      eyebrow: 'LET’S MAKE IT CLEAR',
      title: 'Good questions.\nHonest answers.',
      text: 'Everything from joining the pilot to the two-key handoff. For anything else, the coordinator is a message away.',
    },
    contact: {
      eyebrow: 'IT STARTS WITH A CONVERSATION',
      title: 'Let’s get\nsomething moving.',
      text: 'Join as a family, volunteer your time, or introduce your organization. Tell us a little about yourself and the coordinator will review your message.',
    },
    donate: {
      eyebrow: 'SUPPORT THE WAY FORWARD',
      title: 'Help possibility\ngo a little further.',
      text: 'Your interest in supporting KineticYouth matters. We’re preparing a simple, hosted way to give.',
    },
    privacy: {
      eyebrow: 'YOUR INFORMATION',
      title: 'A clear view\nof what we keep.',
      text: 'This notice describes the current pilot website and app. Please use the contact form for general inquiries and keep student details out of it.',
    },
  };
export function PublicSite({
  page = 'home',
  donationUrl = null,
}: {
  page?: string;
  donationUrl?: string | null;
}) {
  const [menu, setMenu] = useState(false);
  const title = titles[page];
  return (
    <div className="ky-public">
      <a className="ky-skip" href="#main">
        Skip to content
      </a>
      <div className="ky-pilot-strip">
        A community in motion. <span>Explore the North Texas pilot.</span>
        <a href="/login?return_to=%2F%3Fmode%3Dpractice%26viewAs%3Dfamily">Try the practice app</a>
      </div>
      <header className="ky-header">
        <div className="ky-wrap">
          <Logo />
          <button
            className="ky-menu-button"
            aria-label={menu ? 'Close menu' : 'Open menu'}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <nav className={menu ? 'is-open' : ''} aria-label="Main navigation">
            {links.map((l) => (
              <a
                key={l.path}
                href={l.path}
                aria-current={l.path === '/' + page ? 'page' : undefined}
              >
                {l.label}
              </a>
            ))}
            <a href="/login" className="ky-signin">
              Sign in
            </a>
            <a href="/donate" className="ky-button ky-nav-donate">
              <Heart size={16} />
              Donate
            </a>
          </nav>
        </div>
      </header>
      <main id="main">
        {page === 'home' ? (
          <Home />
        ) : (
          <>
            <section className="ky-page-hero ky-wrap">
              <span className="ky-eyebrow">{title?.eyebrow}</span>
              <h1>
                {title?.title.split('\n').map((line, i) => (
                  <span key={line}>
                    {i > 0 && <br />}
                    {line}
                  </span>
                ))}
              </h1>
              <p>{title?.text}</p>
            </section>
            {page === 'how-it-works' && (
              <>
                <section className="ky-wrap ky-page-body">
                  <Steps />
                  <h2>A shared view of the journey.</h2>
                  <div className="ky-role-grid">
                    {roles.map((r) => (
                      <article key={r.name}>
                        <r.icon size={26} />
                        <h3>{r.name}</h3>
                        <p>{r.detail}</p>
                        <a
                          className="ky-text-link"
                          href={'/contact?interest=' + r.role}
                        >
                          {r.action}
                        </a>
                      </article>
                    ))}
                  </div>
                  <div className="ky-callout">
                    <ShieldCheck />
                    <p>
                      A coordinator approves participants and meeting points,
                      assigns drivers, and reviews service records. Requests
                      open 30 minutes to 7 days before pickup. Live pilot access
                      is by invitation.
                    </p>
                  </div>
                  <a className="ky-button" href="/login?return_to=%2F%3Fmode%3Dpractice%26viewAs%3Dfamily">
                    Explore the practice app
                  </a>
                </section>
              </>
            )}
            {page === 'safety' && (
              <section className="ky-wrap ky-page-body">
                <Steps />
                <div className="ky-safety-grid">
                  {[
                    [
                      'People review people.',
                      'A coordinator reviews license restrictions, insurance, consent, screening, and orientation before approving a driver. Software never approves a driver.',
                    ],
                    [
                      'Public places. Agreed plans.',
                      'Approved meeting points and guardian consent are required before booking. A registered receiving adult handles the destination handoff.',
                    ],
                    [
                      'Two keys. No skipped handoffs.',
                      'The server generates both short-lived keys. Key 1 belongs to the guardian; Key 2 is released by the receiving organization after arrival. Used keys are consumed, and repeated incorrect attempts are locked.',
                    ],
                    [
                      'A record of the ride.',
                      'Requests, assignments, handoffs, and service-credit decisions leave an audit trail. A coordinator’s GPS recovery action still requires Key 2.',
                    ],
                    [
                      'Adults stay in the loop.',
                      'There is no private chat with children. Only the guardian, assigned driver, approved receiving staff, and coordinator have the access needed for their roles.',
                    ],
                    [
                      'Know the limits.',
                      'Web location updates can pause on a locked or backgrounded phone. SMS is not active until a provider is configured. A help request records an alert for the coordinator; it is not emergency dispatch. Call 911 for an emergency.',
                    ],
                  ].map(([heading, text]) => (
                    <article key={heading}>
                      <ShieldCheck size={24} />
                      <h3>{heading}</h3>
                      <p>{text}</p>
                    </article>
                  ))}
                </div>
                <div className="ky-callout">
                  <p>
                    <strong>Before the first student ride:</strong> the
                    coordinator must finish onboarding, configure operational
                    contacts, and rehearse the handoff and GPS flow with adults
                    on the actual devices.
                  </p>
                </div>
              </section>
            )}
            {page === 'about' && (
              <section className="ky-wrap ky-page-body ky-about-body">
                <div className="ky-about-statement">
                  <Heart size={38} />
                  <h2>
                    More than miles.
                    <br />A chance to take part.
                  </h2>
                </div>
                <div>
                  <p className="ky-lead">
                    The right opportunity can be close by and still feel out of
                    reach.
                  </p>
                  <p>
                    Families juggle work, school, and everything in between.
                    Student volunteers have time and a willingness to help.
                    Local organizations create places for young people to learn
                    and grow.
                  </p>
                  <p>
                    KineticYouth brings those pieces together. Our first goal is
                    a small, supervised community pilot with clear
                    responsibilities and a verified handoff at each end.
                  </p>
                  <p>
                    We’ll share impact numbers when the team has confirmed them.
                    For now, we’re focused on building the relationships and
                    routines that make a useful ride possible.
                  </p>
                  <a href="/contact" className="ky-button">
                    Be part of the beginning
                  </a>
                </div>
              </section>
            )}
            {page === 'faq' && (
              <section className="ky-wrap ky-page-body ky-narrow">
                <FAQList />
              </section>
            )}
            {page === 'contact' && (
              <section className="ky-wrap ky-page-body ky-contact-grid">
                <aside>
                  <h2>Every connection counts.</h2>
                  <p>
                    We’re welcoming interest from families, student drivers,
                    community partners, and supporters in North Texas.
                  </p>
                  <div className="ky-contact-aside">
                    <MapPin size={23} />
                    <div>
                      <strong>North Texas pilot</strong>
                      <p>Partner locations are being confirmed.</p>
                    </div>
                  </div>
                  <div className="ky-contact-aside">
                    <ShieldCheck size={23} />
                    <div>
                      <strong>Already in the pilot?</strong>
                      <p>
                        Use your workspace to contact the coordinator about a
                        ride.
                      </p>
                      <a href="/login">Open your account</a>
                    </div>
                  </div>
                  <p className="ky-small">
                    This inbox is reviewed manually. For emergencies, call 911.
                  </p>
                </aside>
                <ContactForm />
              </section>
            )}
            {page === 'donate' && (
              <section className="ky-wrap ky-page-body ky-donation-grid">
                <div>
                  <h2>
                    Community makes
                    <br />
                    the journey possible.
                  </h2>
                  <p>
                    Support helps the team build and operate a student
                    transportation pilot. We will publish confirmed giving
                    details and nonprofit information before accepting online
                    gifts.
                  </p>
                  <ul className="ky-checklist">
                    <li>
                      <Check />
                      Hosted checkout; no card details stored here
                    </li>
                    <li>
                      <Check />
                      Clear information before you give
                    </li>
                    <li>
                      <Check />
                      Confirmed impact, when it’s available
                    </li>
                  </ul>
                </div>
                <div className="ky-donation-card">
                  <Heart size={35} />
                  <h2>
                    {donationUrl
                      ? 'Ready to make a difference?'
                      : 'Giving is getting ready.'}
                  </h2>
                  <p>
                    {donationUrl
                      ? 'Continue to our secure, external donation provider to choose your gift.'
                      : 'Our online donation checkout is not connected yet. We’re waiting for the team’s verified account and nonprofit details.'}
                  </p>
                  {donationUrl ? (
                    <a
                      className="ky-button"
                      href={donationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Continue to donation checkout
                    </a>
                  ) : (
                    <>
                      <span className="ky-setup-badge">
                        ONLINE GIVING · COMING SOON
                      </span>
                      <a className="ky-button ky-secondary" href="/contact">
                        Talk to us about supporting
                      </a>
                    </>
                  )}
                  <small>
                    When using Zeffy, any contribution to Zeffy is optional and
                    can be set to $0. Confirm all amounts on the provider’s
                    checkout.
                  </small>
                </div>
              </section>
            )}
            {page === 'privacy' && (
              <section className="ky-wrap ky-page-body ky-narrow ky-privacy">
                <h2>Public website and inquiries</h2>
                <p>
                  The contact form stores your name, email, interest, message,
                  and submission time in the site database for coordinator
                  review. Please don’t include children’s personal details, home
                  addresses, or medical information. We don’t collect
                  payment-card data.
                </p>
                <h2>Pilot records and access</h2>
                <p>
                  Sign-in verifies your email. Only coordinator-approved
                  accounts can access live pilot records. The app stores
                  guardian consent and contacts, student and driver register
                  information, ride records, latest active location, safety
                  events, service-credit reviews, and an audit trail. Each
                  participant sees records according to their role. Receiving
                  organizations see only rides ending at their location.
                </p>
                <h2>Location and practice mode</h2>
                <p>
                  Driver location sharing uses browser permission during an
                  active ride. Updates may stop in the background. Practice mode
                  contains fictional records in a workspace isolated to your
                  signed-in account. Please don’t enter real student data there.
                </p>
                <h2>Retention and requests</h2>
                <p>
                  Contact messages and participant records stay in the database
                  until the operator removes them. The team must establish an
                  operational retention and recovery policy before collecting
                  real student information. Use Contact to request access,
                  correction, or deletion; the coordinator may need to verify
                  your identity.
                </p>
                <h2>Hosting and service providers</h2>
                <p>
                  Cloudflare hosts this website. Supabase provides email sign-in for the KineticYouth app.
                  Optional mapping, text messaging, and hosted donations involve
                  their respective providers when configured. The FAQ helper
                  searches the published FAQs in your browser and does not send
                  your question to a language model.
                </p>
              </section>
            )}
          </>
        )}
      </main>
      <footer className="ky-footer">
        <div className="ky-wrap">
          <div className="ky-footer-top">
            <div>
              <Logo />
              <p>
                A community in motion.
                <br />A future within reach.
              </p>
            </div>
            <div>
              <span>EXPLORE</span>
              {links.slice(0, 3).map((l) => (
                <a href={l.path} key={l.path}>
                  {l.label}
                </a>
              ))}
            </div>
            <div>
              <span>GET INVOLVED</span>
              <a href="/contact?interest=family">Families</a>
              <a href="/contact?interest=driver">Student drivers</a>
              <a href="/contact?interest=organization">Organizations</a>
              <a href="/donate">Donate</a>
            </div>
            <div>
              <span>STAY CONNECTED</span>
              <a href="/faq">FAQs</a>
              <a href="/contact">Contact the team</a>
              <a href="/login">Sign in to the app</a>
            </div>
          </div>
          <div className="ky-footer-bottom">
            <span>© {new Date().getFullYear()} KineticYouth</span>
            <span>Made for the way forward.</span>
            <a href="/privacy">Privacy notice</a>
          </div>
        </div>
      </footer>
      <Assistant />
    </div>
  );
}
