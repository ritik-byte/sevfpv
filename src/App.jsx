import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useSearchParams } from 'react-router';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Check,
  Cpu,
  Crosshair,
  FlaskConical,
  Image as ImageIcon,
  Layers,
  Menu,
  MessageCircle,
  Minus,
  Moon,
  Paperclip,
  Plus,
  Radio,
  Rotate3D,
  Send,
  Sun,
  Wrench,
  X,
} from 'lucide-react';
import DroneQuoteWizard from './components/DroneQuoteWizard';
import PrintStudioForm from './components/PrintStudioForm';
import {
  BYTELAB_URL,
  CONTACT_EMAIL,
  GALLERY_ITEMS,
  STORE_URL,
  WHATSAPP_URL,
  buildWhatsAppChatUrl,
  fileToAttachment,
} from './config';
import { DRONE_PRESETS, MATERIAL_GUIDE, PRINT_PRESETS } from './data/presets';

const DroneScene = lazy(() => import('./DroneScene'));

const Arrow = () => <ArrowUpRight size={18} />;

function Button({ children, to, href, secondary = false, ...props }) {
  const cls = `button ${secondary ? 'button-secondary' : ''}`;
  return href ? (
    <a href={href} className={cls} target="_blank" rel="noreferrer" {...props}>
      {children}
      <Arrow />
    </a>
  ) : (
    <Link to={to} className={cls} {...props}>
      {children}
      <Arrow />
    </Link>
  );
}

function Label({ children }) {
  return (
    <div className="eyebrow">
      <span /> {children}
    </div>
  );
}

function Brand() {
  return (
    <Link className="brand" to="/" aria-label="SARVFPV home">
      <img src="/images/servfpv-logo.png" alt="SARVFPV emblem" />
      <span>
        SARV<span className="orange">FPV</span>
      </span>
    </Link>
  );
}

function Header({ theme, onToggleTheme }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
    const names = {
      '/': 'Custom Drones, Drone Labs & 3D Design',
      '/drones': 'Explore FPV & Platforms',
      '/bytelab': 'ByteLab · Virtual Electronics Lab',
      '/drone-labs': 'Drone Labs & R&D',
      '/custom-build': 'Custom Drone Builds & Quick Quote',
      '/3d-printing': '3D Custom Design & Decorative Printing',
      '/about': 'About SARVFPV',
      '/contact': 'Contact & Quotes',
      '/privacy': 'Privacy Policy',
    };
    document.title = `SARVFPV — ${names[pathname] || 'Page not found'}`;
  }, [pathname]);

  return (
    <>
      <header className="header">
        <Brand />
        <nav className={open ? 'nav open' : 'nav'} aria-label="Main navigation">
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/drones">Explore FPV</NavLink>
          <NavLink to="/drone-labs">Drone Labs</NavLink>
          <NavLink to="/custom-build">Custom builds</NavLink>
          <NavLink to="/3d-printing">3D Print & Design</NavLink>
          <NavLink to="/bytelab">ByteLab</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/contact">Contact</NavLink>
        </nav>
        <div className="header-actions">
          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            title={theme === 'light' ? 'Dark theme' : 'Light theme'}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <a className="nav-store" href={STORE_URL} target="_blank" rel="noreferrer">
            Visit store <Arrow />
          </a>
        </div>
        <button
          className="menu-toggle"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label="Toggle navigation"
        >
          {open ? <X /> : <Menu />}
        </button>
      </header>
    </>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        <Brand />
        <p>
          We build and tune drones, prototype flight systems and print custom parts.
        </p>
        <div>
          <span className="footer-label">SERVICES</span>
          <Link to="/custom-build">Custom drone quote</Link>
          <Link to="/drone-labs">Drone Labs & VTOL</Link>
          <Link to="/3d-printing">3D design & print</Link>
          <Link to="/drones">Explore FPV</Link>
          <a href={STORE_URL} target="_blank" rel="noreferrer">
            Online store <ArrowUpRight size={12} />
          </a>
        </div>
        <div>
          <span className="footer-label">PROJECTS</span>
          <Link to="/bytelab">ByteLab electronics lab</Link>
          <span className="footer-label">CONNECT</span>
          <Link to="/contact">Contact & enquiry</Link>
          <Link to="/about">About SARVFPV</Link>
          {WHATSAPP_URL && (
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer">
              WhatsApp community <ArrowUpRight size={12} />
            </a>
          )}
          {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>}
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} SARVFPV. All rights reserved.</span>
        <span>Custom Drones · Drone Labs · 3D Printing</span>
        <Link to="/privacy">Privacy policy</Link>
      </div>
    </footer>
  );
}

const catalogItems = [
  {
    name: 'Custom FPV drones',
    tag: 'MICRO TO 7-INCH LONG-RANGE',
    description:
      'Tinywhoops, 2.5" micros, 5" freestyle rigs, and 7" long-range frames built, tuned, and flight-tested to your gear.',
    icon: Crosshair,
    filter: 'Drones',
    image: '/images/fpv-fleet.jpg',
    alt: 'Lineup of five custom FPV drones from tinywhoop to 7-inch long-range',
    to: '/custom-build#quote',
    cta: 'Configure your drone',
  },
  {
    name: 'Parts & electronics',
    tag: 'FRAMES · MOTORS · STACKS',
    description:
      'Need specific frames, motors, flight controllers, or help matching compatible components? Check our store or ask our bench.',
    icon: Cpu,
    filter: 'Components',
    image: '/images/fpv-workbench.png',
    alt: 'FPV carbon frame, brushless motors and flight electronics on workbench',
    to: '/contact?interest=Drone%20products',
    cta: 'Enquire about parts',
  },
  {
    name: 'Drone Labs & VTOL',
    tag: 'R&D · AUTONOMOUS · HEAVY-LIFT',
    description:
      'Hybrid VTOL quadplanes, Pixhawk heavy-lift platforms, telemetry integration, PID tuning, and crash rebuilds.',
    icon: FlaskConical,
    filter: 'Drone Labs',
    image: '/images/vtol-lab.jpg',
    alt: 'White VTOL quadplane prototype tested in SARVFPV Drone Labs',
    to: '/drone-labs',
    cta: 'Explore Drone Labs',
  },
  {
    name: 'Custom 3D design & print',
    tag: 'UPLOAD 3D FILE OR PHOTO',
    description:
      'Decorative desk pieces, custom gifts, enclosures, and drone TPU mounts. Send a 3D file (.stl/.step) or a photo for CAD + print.',
    icon: Layers,
    filter: '3D Print',
    image: '/images/3d-hoodie-holder.jpg',
    alt: 'Custom 3D printed black hoodie pen organizer on a wooden desk',
    to: '/3d-printing',
    cta: 'Start a 3D print',
  },
  {
    name: 'Custom builds',
    tag: 'YOUR MISSION. OUR WORKBENCH.',
    description:
      'Have a specific flight goal or budget? Put your requirements into our 3-step quote builder and we will reply with a complete build plan.',
    icon: Wrench,
    filter: 'Custom',
    image: '/images/fpv-hover.jpg',
    alt: '5-inch custom FPV drone hovering outdoors with spinning green propellers',
    to: '/custom-build',
    cta: 'Start your build',
  },
];

function CategoryCards({ filtered = false }) {
  const [filter, setFilter] = useState('All');
  const items = catalogItems.filter((c) => filter === 'All' || c.filter === filter);

  return (
    <>
      {filtered && (
        <div className="filters" aria-label="Filter services and products">
          {['All', 'Drones', 'Components', 'Drone Labs', '3D Print', 'Custom'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={filter === f ? 'selected' : ''}
              aria-pressed={filter === f}
            >
              {f}
            </button>
          ))}
        </div>
      )}
      <div className="category-grid">
        {items.map((c, i) => (
          <Link className="category-card" key={c.name} to={c.to}>
            <div className="category-image">
              <img src={c.image} alt={c.alt} />
              <span className="card-number">0{i + 1} /</span>
              <span className="round-arrow">
                <Arrow />
              </span>
            </div>
            <div className="category-copy">
              <small>{c.tag}</small>
              <h3>{c.name}</h3>
              <p>{c.description}</p>
              <span className="text-link">
                {c.cta} <ArrowRight size={16} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

function BuildSteps() {
  return (
    <div className="steps">
      {[
        [
          '01',
          'Send your requirement',
          'Use the quick 3-step drone builder or upload a photo / 3D file. Share your goal and budget in under a minute.',
        ],
        [
          '02',
          'Receive your custom quote',
          'We review compatibility, components, or CAD sizing and reply directly with a clear build breakdown and price.',
        ],
        [
          '03',
          'Built, tested & delivered',
          'Once approved, we assemble, bench-tune, test-fly (or 3D print and finish) your order before dispatch.',
        ],
      ].map(([n, t, d]) => (
        <div className="step" key={n}>
          <span>{n}</span>
          <h3>{t}</h3>
          <p>{d}</p>
        </div>
      ))}
    </div>
  );
}

function Community() {
  return (
    <section className="community section">
      <div className="community-icon">
        <Radio size={36} />
      </div>
      <div>
        <h2>Talk to the workshop</h2>
        <p>Send us a sketch, a parts list or a question about your build.</p>
      </div>
      <div className="community-actions">
        <Button to="/contact">Contact us</Button>
        {WHATSAPP_URL && (
          <Button href={WHATSAPP_URL} secondary>
            WhatsApp community
          </Button>
        )}
      </div>
    </section>
  );
}

function PresetCatalog() {
  const [tab, setTab] = useState('drones');

  return (
    <section id="quick-ask" className="section preset-catalog">
      <div className="section-heading">
        <div>
          <Label>REQUEST A QUOTE</Label>
          <h2>Drone builds and 3D prints</h2>
        </div>
        <div>
          <p>Choose a starting point and adjust the specifications in your quote.</p>
          <div className="filters" role="tablist" aria-label="Preset category">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'drones'}
              className={tab === 'drones' ? 'selected' : ''}
              onClick={() => setTab('drones')}
            >
              Custom Drone Packages ({DRONE_PRESETS.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'prints'}
              className={tab === 'prints' ? 'selected' : ''}
              onClick={() => setTab('prints')}
            >
              3D Design & Print Presets ({PRINT_PRESETS.length})
            </button>
          </div>
        </div>
      </div>

      {tab === 'drones' ? (
        <div className="preset-cards-grid">
          {DRONE_PRESETS.map((preset) => (
            <article className="preset-card" key={preset.id}>
              <div className="preset-card-top">
                <small>{preset.budget}</small>
                <h3>{preset.name}</h3>
                <p>{preset.tagline}</p>
              </div>
              <dl className="spec-list">
                {preset.specs.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <Button to={`/custom-build?preset=${preset.id}#quote`}>Select & Request Quote</Button>
            </article>
          ))}
        </div>
      ) : (
        <div className="preset-cards-grid four">
          {PRINT_PRESETS.map((preset) => (
            <article className="preset-card" key={preset.id}>
              <div className="preset-card-top">
                <small>{preset.color}</small>
                <h3>{preset.name}</h3>
                <p>{preset.tagline}</p>
              </div>
              <dl className="spec-list">
                {preset.specs.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="preset-card-actions">
                <Button to={`/3d-printing?preset=${preset.id}&mode=photo#print-quote`}>
                  Upload Photo
                </Button>
                <Button to={`/3d-printing?preset=${preset.id}&mode=model#print-quote`} secondary>
                  Upload 3D File
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function WorkshopGallery() {
  return (
    <section className="section gallery-section">
      <div className="section-heading">
        <div>
          <Label>WORKSHOP GALLERY</Label>
          <h2>On the bench and in flight</h2>
        </div>
        <div>
          <Link className="text-link" to="/drone-labs">
            See Drone Labs capabilities <Arrow />
          </Link>
        </div>
      </div>
      <div className="gallery-grid">
        {GALLERY_ITEMS.map((item) => (
          <figure className="gallery-card" key={item.src}>
            <div className="gallery-media">
              <img src={item.src} alt={item.alt} />
            </div>
            <figcaption>
              <small>{item.tag}</small>
              <h3>{item.title}</h3>
              <p>{item.caption}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function ByteLabFeature({ standalone = false }) {
  const Heading = standalone ? 'h1' : 'h2';
  const destination = standalone ? { href: BYTELAB_URL, target: '_blank', rel: 'noreferrer' } : { to: '/bytelab' };
  const Preview = standalone ? 'a' : Link;
  return (
    <section className="bytelab section" aria-labelledby="bytelab-heading">
      <div>
        <Label>SOFTWARE PROJECT</Label>
        <Heading id="bytelab-heading">ByteLab</Heading>
        <p className="byte-subtitle">Virtual electronics lab</p>
        <p>
          ByteLab is our browser-based workspace for circuit design, Arduino programming and
          analog analysis. Wire a sensor, run a sketch and see how the readings change.
        </p>
        {standalone ? (
          <Button href={BYTELAB_URL}>Start designing</Button>
        ) : (
          <Link className="button" to="/bytelab">Explore ByteLab <ArrowRight size={18} /></Link>
        )}
      </div>
      <Preview {...destination}>
        <img src="/images/bytelab.jpg" width="1040" height="810" loading={standalone ? 'eager' : 'lazy'}
          alt="ByteLab’s Arduino distance sensor circuit and sample measurement" />
      </Preview>
    </section>
  );
}

const circuitExamples = [
  ['blink', 'Two LEDs, one rhythm', 'Change the delay in the sketch to make the two LEDs alternate faster or slower.'],
  ['ultrasonic', 'Ultrasonic distance example', 'Move the target and watch the Serial output. Try a missing echo to see how the sketch handles a timeout.'],
  ['lcd', 'Build a live LCD dashboard', 'Use the LiquidCrystal library to display changing readings on a 16 × 2 screen.'],
];

function DistanceDemo() {
  const [pulse, setPulse] = useState(3480);
  const distance = (pulse / 58).toFixed(1);
  return (
    <section className="distance-demo" aria-labelledby="distance-title">
      <div>
        <Label>ARDUINO UNO · HC-SR04</Label>
        <h2 id="distance-title">Measure distance with an echo</h2>
        <p>
          An ultrasonic sensor sends out a pulse and waits for the echo. A longer wait means
          a more distant object. Move the slider to see how the sketch estimates the
          one-way distance from the round-trip time.
        </p>
        <pre><code>{'distanceCm = duration / 58.0;\nSerial.println(distanceCm);'}</code></pre>
      </div>
      <div className="pulse-control">
        <label htmlFor="pulse">Echo duration <strong>{pulse} µs</strong></label>
        <input id="pulse" type="range" min="116" max="11600" step="58" value={pulse}
          aria-valuetext={pulse + ' microseconds'} onChange={event => setPulse(Number(event.target.value))} />
        <output htmlFor="pulse" aria-label="Estimated distance">{distance} cm</output>
        <small>Illustrative calculation · {pulse} µs ÷ 58 µs/cm</small>
      </div>
    </section>
  );
}

function ByteLabPage() {
  return (
    <article className="byte-project">
      <ByteLabFeature standalone />
      <div className="section">
        <div className="byte-intro">
          <h2>What can you test?</h2>
          <p>Students and educators can explore a circuit together. Makers and engineers can
            check individual parts of an IoT or embedded system before assembling hardware.</p>
        </div>
        <div className="byte-columns">
          <div>
            <h3>Arduino programs</h3>
            <p>Choose an Uno, Nano or Mega. Add components, wire the pins and write a sketch.
              Select <strong>Build sketch</strong>, then <strong>Run</strong>. Open <strong>Serial</strong> to check the readings.</p>
          </div>
          <div>
            <h3>Analog circuits</h3>
            <p>In the separate SPICE workspace, set component values and run DC, transient,
              AC or noise analysis. Change a capacitor and compare the response.</p>
          </div>
          <div>
            <h3>Measurements</h3>
            <p>Inspect readings and waveforms, then export your work to share the experiment
              with a class or review a design with your team.</p>
          </div>
        </div>
        <DistanceDemo />
        <div className="byte-intro">
          <h2>Try a circuit in ByteLab</h2>
          <p>Open ByteLab and find these Arduino Uno projects under “Explore an example”.
            Each one comes with a wired circuit and a sketch you can edit.</p>
        </div>
        <div className="byte-columns">
          {circuitExamples.map(([id, title, text]) => (
            <figure key={id}>
              <img loading="lazy" src={'/images/lab-' + id + '.webp'} alt={title + ' wiring on the ByteLab canvas'} />
              <figcaption><h3>{title}</h3><p>{text}</p></figcaption>
            </figure>
          ))}
        </div>
        <Button href={BYTELAB_URL + '#bl-flow-panel'}>Open ByteLab</Button>
      </div>
    </article>
  );
}

function Home() {
  return (
    <>
      <section className="flight">
        <img src="/images/fpv-hero.png" alt="Carbon fibre FPV quadcopter with orange propellers" fetchPriority="high" />
        <div>
          <h1>Custom drones.<br />Built for your flight.</h1>
          <p>
            We assemble, tune and test FPV drones for freestyle, filming and long-range flights.
            Tell us how you fly and we’ll put together a parts list and quote.
          </p>
          <div className="flight-links">
            <Button to="/custom-build#quote">Request a build quote</Button>
            <Link to="/custom-build#explorer"><Rotate3D size={19} /> Explore in 3D</Link>
          </div>
        </div>
      </section>
      <div className="workshop-links">
        <Link to="/drone-labs">Drone Labs <ArrowRight size={19} /></Link>
        <Link to="/3d-printing">3D design &amp; printing <ArrowRight size={19} /></Link>
        <Link to="/bytelab">ByteLab simulator <ArrowRight size={19} /></Link>
      </div>
      <WorkshopGallery />
      <ByteLabFeature />
      <PresetCatalog />
      <Community />
    </>
  );
}

function PageIntro({ label, title, description }) {
  return (
    <div className="page-intro">
      <Label>{label}</Label>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}

function Drones() {
  return (
    <>
      <section className="section">
        <PageIntro
          label="GEAR UP. GET OUT THERE."
          title={
            <>
              Drones, lab rigs,
              <br />
              <em>parts & 3D builds.</em>
            </>
          }
          description="Explore FPV platforms, Drone Labs engineering, custom 3D printing, and components available at servfpv.store."
        />
        <CategoryCards filtered />
        <div className="store-banner">
          <div>
            <h3>Looking for ready parts and accessories?</h3>
            <p>Browse current products, specifications, prices and stock in our online store.</p>
          </div>
          <Button href={STORE_URL}>Visit servfpv.store</Button>
        </div>
      </section>
      <Community />
    </>
  );
}

function DroneLabs() {
  const labCapabilities = [
    {
      num: '01',
      title: 'VTOL & Fixed-Wing Integration',
      desc: 'Hybrid vertical-takeoff quadplane airframes configured for transition flight, efficient cruise, and field deployment.',
    },
    {
      num: '02',
      title: 'Heavy-Lift & Autonomous Controllers',
      desc: 'Carbon multirotors with Pixhawk / ArduPilot / PX4 setups, GPS masts, redundant power, and long-range telemetry.',
    },
    {
      num: '03',
      title: 'PID Tuning, Diagnostics & Rebuilds',
      desc: 'Vibration analysis, blackbox log review, clean soldering, ESC/motor replacement, and crash recovery.',
    },
    {
      num: '04',
      title: 'Custom 3D Printed Sensor Pods',
      desc: 'In-house CAD and 3D printing for camera gimbals, LiDAR brackets, GPS mounts, and protective TPU hardware.',
    },
  ];

  return (
    <>
      <section className="section">
        <PageIntro
          label="SARVFPV DRONE LABS"
          title={
            <>
              Prototyping, testing,
              <br />
              <em>and flight engineering.</em>
            </>
          }
          description="Beyond hobby FPV, our Drone Labs bench supports VTOL aircraft, heavy-lift multirotors, autonomous flight controllers, payload integration, and repair diagnostics."
        />

        <div className="lab-hero-grid">
          <figure className="lab-photo-card">
            <img
              src="/images/vtol-lab.jpg"
              alt="White VTOL quadplane prototype on test pavement"
            />
            <figcaption>
              <strong>VTOL Quadplane Testing</strong>
              <span>Airframe assembly, transition tuning, and ground verification.</span>
            </figcaption>
          </figure>
          <figure className="lab-photo-card">
            <img
              src="/images/heavylift-quad.jpg"
              alt="Large carbon quadcopter with flight controller and GPS mast"
            />
            <figcaption>
              <strong>Heavy-Lift & Autonomous Rig</strong>
              <span>Clean wiring, GPS mast placement, and carbon prop balancing.</span>
            </figcaption>
          </figure>
        </div>

        <div className="lab-capabilities">
          {labCapabilities.map((cap) => (
            <div className="lab-cap-card" key={cap.num}>
              <span>{cap.num}</span>
              <h3>{cap.title}</h3>
              <p>{cap.desc}</p>
            </div>
          ))}
        </div>

        <div className="store-banner">
          <div>
            <h3>Need Drone Labs support for a project or prototype?</h3>
            <p>
              Tell us your payload, flight duration, or repair issue and we will reply with a
              practical engineering plan.
            </p>
          </div>
          <Button to="/custom-build?platform=VTOL%20%2F%20Fixed-Wing%20(Drone%20Lab)#quote">
            Request Lab Quote
          </Button>
        </div>
      </section>
      <Community />
    </>
  );
}

function ThreeDPrinting() {
  const [params] = useSearchParams();

  return (
    <>
      <section className="section">
        <PageIntro
          label="3D CUSTOM DESIGN & DECORATIVE STUDIO"
          title={
            <>
              Your photo or 3D file.
              <br />
              <em>Designed & printed cleanly.</em>
            </>
          }
          description="We create both decorative custom 3D prints (desk organizers, gifts, models, signage) and functional engineering parts (drone mounts, canopies, brackets, enclosures)."
        />

        <div className="print-hero-band">
          <div className="print-options-summary">
            <div className="print-option-box">
              <ImageIcon size={20} />
              <div>
                <h3>Option 1: Upload a Photo or Sketch</h3>
                <p>
                  No 3D file needed. Upload a reference image or drawing with rough size notes — we
                  build the 3D CAD model for you and print it.
                </p>
              </div>
            </div>
            <div className="print-option-box">
              <Box size={20} />
              <div>
                <h3>Option 2: Upload Your 3D File</h3>
                <p>
                  Already have an .STL, .OBJ, .3MF, or .STEP file? Upload it below, inspect STL
                  dimensions live, pick material & color, and request a print quote.
                </p>
              </div>
            </div>
          </div>
          <figure className="print-showcase-photo">
            <img
              src="/images/3d-hoodie-holder.jpg"
              alt="Custom 3D printed matte black hoodie desk pen holder"
            />
            <figcaption>
              <strong>Real custom print example</strong>
              <span>Matte black 3D-printed hoodie desk organizer with fine fabric surface detail.</span>
            </figcaption>
          </figure>
        </div>

        <div id="print-quote" className="print-form-wrap">
          <Label>START YOUR 3D REQUEST</Label>
          <h2>Upload your photo or 3D file for a quick quote.</h2>
          <PrintStudioForm
            initialPreset={params.get('preset') || ''}
            initialMode={params.get('mode') || ''}
          />
        </div>

        <div className="material-guide-section">
          <Label>MATERIAL SPECIFICATION GUIDE</Label>
          <h2>Choose the right material for decorative or drone use.</h2>
          <div className="table-wrap">
            <table className="material-table">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Strength</th>
                  <th>Heat Limit</th>
                  <th>Impact</th>
                  <th>Recommended Use</th>
                </tr>
              </thead>
              <tbody>
                {MATERIAL_GUIDE.map((row) => (
                  <tr key={row.material}>
                    <td>
                      <strong>{row.material}</strong>
                    </td>
                    <td>{row.strength}</td>
                    <td>{row.heat}</td>
                    <td>{row.impact}</td>
                    <td>{row.bestFor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <Community />
    </>
  );
}

function CustomBuild() {
  const [params] = useSearchParams();
  const [style, setStyle] = useState('Freestyle');

  return (
    <>
      <section className="section">
        <PageIntro
          label="CUSTOM DRONE BUILDER"
          title={
            <>
              Your requirements.
              <br />
              <em>Straight to our bench.</em>
            </>
          }
          description="Complete our 3-step drone requirement builder below so we can quote the right frame, motors, flight stack, and radio/video gear for you."
        />

        <DroneQuoteWizard
          initialPlatform={params.get('platform') || ''}
          initialPreset={params.get('preset') || ''}
        />

        <div id="explorer" className="build-explorer">
          <div className="explorer-copy">
            <Label>INTERACTIVE CONCEPT VIEWER</Label>
            <h2>Inspect a 3D frame layout.</h2>
            <p>
              Preview how different flying goals change the build approach, then send an enquiry
              pre-filled with your chosen flight style.
            </p>
            <div className="style-options">
              {['Freestyle', 'Cinematic', 'Long-range'].map((s) => (
                <button
                  key={s}
                  aria-pressed={style === s}
                  onClick={() => setStyle(s)}
                  className={style === s ? 'selected' : ''}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="style-description">
              {
                {
                  Freestyle:
                    'Agile 5-inch geometry, responsive motor/prop pairing, and durable carbon arms.',
                  Cinematic:
                    'Smooth-tuned PID profile, vibration isolation, and camera mounting for stabilized video.',
                  'Long-range':
                    'Efficiency-focused props, GPS rescue, long-range ELRS/Crossfire link, and endurance battery sizing.',
                }[style]
              }
            </div>
            <Button
              to={`/contact?interest=Custom%20drone%20build&style=${encodeURIComponent(style)}`}
            >
              Enquire about this build
            </Button>
            <small className="art-note">
              Interactive 3D reference model. Exact parts and pricing are confirmed in your quote.
            </small>
          </div>
          <Suspense fallback={<div className="scene-loading">Loading your 3D workbench…</div>}>
            <DroneScene flightStyle={style} />
          </Suspense>
        </div>

        <BuildSteps />
      </section>

      <section className="section faq-section">
        <Label>COMMON QUESTIONS</Label>
        <h2>Before we build or print.</h2>
        <Faq />
      </section>
      <Community />
    </>
  );
}

function Faq() {
  return (
    <div className="faq">
      {[
        [
          'How does the custom drone quote process work?',
          'Use the 3-step quote builder on the Custom Builds page to pick your platform, video/radio preference, flight goal, and budget. We receive your exact specs and reply with a component list, total price, and estimated build timeline.',
        ],
        [
          'Can I order a 3D print if I only have a photo and no 3D file?',
          'Yes. On our 3D Print & Design page, choose Option 1 (Upload a Photo or Sketch). Share your reference image, approximate dimensions, and purpose — we design the 3D CAD model for you and 3D print it.',
        ],
        [
          'What 3D files and materials do you support?',
          'You can upload .STL, .OBJ, .3MF, or .STEP/.STP files directly. We print decorative and lifestyle objects as well as functional drone parts in PLA, Matte PLA, PETG, flexible TPU 95A, ABS/ASA, and Carbon-Fiber Nylon.',
        ],
        [
          'What kind of projects does Drone Labs handle?',
          'Drone Labs handles VTOL quadplanes, heavy-lift carbon multirotors, Pixhawk/ArduPilot integration, telemetry setup, crash diagnostics, and custom 3D-printed payload or sensor mounts.',
        ],
        [
          'I am new to FPV — can you help me pick compatible gear?',
          'Yes. Just select "Recommend for me" in the quote steps and mention what gear (if any) you already own. We will suggest a balanced setup for your budget.',
        ],
      ].map(([q, a]) => (
        <details key={q}>
          <summary>
            {q}
            <Plus className="plus" size={18} />
            <Minus className="minus" size={18} />
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}

function About() {
  return (
    <>
      <section className="section">
        <PageIntro
          label="MEET SARVFPV"
          title={
            <>
              Custom drone builders.
              <br />
              <em>Drone Labs & 3D makers.</em>
            </>
          }
          description="SARVFPV combines custom FPV and VTOL drone building with hands-on Drone Labs testing and in-house 3D CAD design & printing."
        />
        <div className="about-grid">
          <img
            src="/images/fpv-fleet.jpg"
            alt="Collection of five custom FPV drones built at SARVFPV"
          />
          <div>
            <Label>OUR WORKBENCH</Label>
            <h2>Built around real flights and real parts.</h2>
            <p>
              Every pilot and maker has a different goal — from a 2.5-inch backyard micro or 5-inch
              freestyle rig to a VTOL test platform or a custom decorative 3D-printed piece for your
              desk.
            </p>
            <p>
              We keep the process simple: tell us what you want to build or print, send a photo or
              file if you have one, get a clear quote, and talk directly to the builder handling
              your project.
            </p>
            <div className="inline-actions">
              <Button to="/custom-build#quote">Start a drone quote</Button>
              <Button to="/3d-printing" secondary>
                3D print studio
              </Button>
            </div>
          </div>
        </div>
      </section>
      <WorkshopGallery />
      <Community />
    </>
  );
}

function Contact() {
  const [params] = useSearchParams();
  const validInterests = [
    'Custom drone build',
    '3D design & print',
    'Drone labs / R&D',
    'Drone products',
    'Ready-to-fly drone',
    'Other',
  ];
  const initial = validInterests.includes(params.get('interest'))
    ? params.get('interest')
    : 'Custom drone build';

  const [state, setState] = useState({ status: 'idle', message: '' });
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');

  function handleFileChange(e) {
    const picked = e.target.files?.[0];
    setFileError('');
    if (!picked) {
      setFile(null);
      return;
    }
    if (!/\.(jpg|jpeg|png|webp|pdf|stl|obj|3mf|step|stp)$/i.test(picked.name)) {
      setFileError('Supported files: JPG, PNG, WebP, PDF, STL, OBJ, 3MF, STEP.');
      return;
    }
    if (picked.size > 2.4 * 1024 * 1024) {
      setFileError('Please keep files under 2.4 MB or paste a Drive link in your message.');
      return;
    }
    setFile(picked);
  }

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setState({ status: 'sending', message: '' });
    try {
      const attachments = file ? [await fileToAttachment(file)] : [];
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, consent: data.consent === 'on', attachments }),
        signal: AbortSignal.timeout(25000),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Unable to send your message. Please try again.');
      }
      setState({
        status: 'success',
        message: 'Message sent. Thanks for reaching out — we will reply with details shortly.',
      });
      setFile(null);
      form.reset();
    } catch (error) {
      setState({
        status: 'error',
        message:
          error.name === 'TimeoutError'
            ? 'The request timed out. Please try again shortly.'
            : error.message || 'Connection problem. Please try again.',
      });
    }
  }

  return (
    <section className="section contact-section">
      <PageIntro
        label="EASY CONTACT"
        title={
          <>
            Talk directly to
            <br />
            <em>our workshop.</em>
          </>
        }
        description="Send a custom drone question, Drone Labs enquiry, or 3D print idea — or jump straight to our step-by-step quote tools."
      />
      <div className="contact-grid">
        <aside>
          <div className="contact-detail">
            <Wrench />
            <h3>Need a quick drone quote?</h3>
            <p>Use our 3-step builder to pick your frame style, video link, and budget fast.</p>
            <Link className="text-link" to="/custom-build#quote">
              Open 3-step drone builder <Arrow />
            </Link>
          </div>
          <div className="contact-detail">
            <Layers />
            <h3>Have a 3D file or photo?</h3>
            <p>Upload your STL/STEP model or reference image for custom CAD & printing.</p>
            <Link className="text-link" to="/3d-printing">
              Open 3D print studio <Arrow />
            </Link>
          </div>
          <div className="contact-detail">
            <Box />
            <h3>Looking for ready products?</h3>
            <a className="text-link" href={STORE_URL} target="_blank" rel="noreferrer">
              Visit servfpv.store <Arrow />
            </a>
          </div>
          {CONTACT_EMAIL && (
            <div className="contact-detail">
              <Send />
              <h3>Email us directly</h3>
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </div>
          )}
          {WHATSAPP_URL && (
            <div className="contact-detail">
              <MessageCircle />
              <h3>Quick WhatsApp chat</h3>
              <a
                className="text-link"
                href={buildWhatsAppChatUrl('Hi SARVFPV, I would like to discuss a custom build or 3D print.')}
                target="_blank"
                rel="noreferrer"
              >
                Message on WhatsApp <Arrow />
              </a>
            </div>
          )}
        </aside>

        <form className="contact-form" onSubmit={submit}>
          <h2>Send a message or quote enquiry.</h2>
          <p>Fields marked * are required. You can also attach a reference photo or 3D file.</p>
          <div className="form-row">
            <label>
              Your name *
              <input
                name="name"
                placeholder="Alex Morgan"
                minLength={2}
                maxLength={100}
                autoComplete="name"
                required
              />
            </label>
            <label>
              Email address *
              <input
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                maxLength={254}
                required
              />
            </label>
          </div>
          <div className="form-row">
            <label>
              Phone / WhatsApp <span>(optional)</span>
              <input
                name="phone"
                type="tel"
                placeholder="Your contact number"
                autoComplete="tel"
                maxLength={30}
              />
            </label>
            <label>
              I’m interested in *
              <select name="interest" defaultValue={initial}>
                {validInterests.map((i) => (
                  <option key={i}>{i}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Optional photo or 3D file <span>(JPG, PNG, PDF, STL, OBJ, 3MF, STEP — max 2.4 MB)</span>
            <div className="file-inline">
              <label className="file-trigger">
                <Paperclip size={15} />
                <span>{file ? file.name : 'Attach reference photo or 3D file'}</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,.stl,.obj,.3mf,.step,.stp"
                  onChange={handleFileChange}
                />
              </label>
              {file && (
                <button
                  type="button"
                  className="file-clear"
                  aria-label="Remove attached file"
                  onClick={() => setFile(null)}
                >
                  <X size={15} />
                </button>
              )}
            </div>
            {fileError && <small className="field-error">{fileError}</small>}
          </label>
          <label>
            Tell us about your idea *
            <textarea
              name="message"
              placeholder="Your flying goals, budget, Drone Labs requirements, or 3D print dimensions…"
              defaultValue={
                params.get('style')
                  ? `I'm interested in a ${params.get('style').slice(0, 40).toLowerCase()} drone build. `
                  : ''
              }
              minLength={20}
              maxLength={5000}
              rows={6}
              required
            />
          </label>
          <div className="honeypot" aria-hidden="true">
            <label>
              Leave this blank
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <label className="consent">
            <input type="checkbox" name="consent" required />
            <span>
              I agree to be contacted about my enquiry and have read the{' '}
              <Link to="/privacy">privacy policy</Link>.
            </span>
          </label>
          <button className="button" type="submit" disabled={state.status === 'sending'}>
            {state.status === 'sending' ? 'Sending your message…' : 'Send your message'}
            <Send size={17} />
          </button>
          <div
            role={state.status === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`form-status ${state.status}`}
          >
            {state.message}
          </div>
        </form>
      </div>
    </section>
  );
}

function Privacy() {
  return (
    <section className="section legal">
      <PageIntro
        label="YOUR INFORMATION"
        title="Privacy policy"
        description="How SARVFPV handles information and uploaded reference files submitted through this website."
      />
      <h2>When you contact us or request a quote</h2>
      <p>
        We receive your name, email address, optional phone/WhatsApp number, requirement selections,
        message, and any optional reference photo or 3D file you choose to attach. We use this
        information solely to evaluate your project, prepare a quote, and communicate with you.
      </p>
      <h2>Email delivery and file handling</h2>
      <p>
        Enquiries and optional file attachments are delivered directly to the SARVFPV workshop
        inbox through our mail provider. This website does not store your form submissions or
        uploaded files in a public database.
      </p>
      <h2>Your choices</h2>
      <p>
        Do not submit payment card details or unrelated sensitive personal documents. You can
        request updates or deletion of your enquiry correspondence by replying to our email or using
        the <Link to="/contact">contact page</Link>.
      </p>
      <h2>External links</h2>
      <p>
        Links to our online store (servfpv.store) and WhatsApp connect to external services governed
        by their own privacy policies.
      </p>
    </section>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('sarvfpv-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('sarvfpv-theme', theme);
    } catch {
      // Ignore storage errors in private browsing
    }
  }, [theme]);

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
      />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/drones" element={<Drones />} />
          <Route path="/bytelab" element={<ByteLabPage />} />
          <Route path="/drone-labs" element={<DroneLabs />} />
          <Route path="/custom-build" element={<CustomBuild />} />
          <Route path="/3d-printing" element={<ThreeDPrinting />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route
            path="*"
            element={
              <section className="section">
                <PageIntro
                  label="404 / OFF COURSE"
                  title="Let’s get you back in the air."
                  description="This page couldn’t be found."
                />
                <Button to="/">Back to home</Button>
              </section>
            }
          />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
