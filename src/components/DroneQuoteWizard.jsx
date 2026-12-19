import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  MessageCircle,
  Paperclip,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { WHATSAPP_URL, buildWhatsAppChatUrl, fileToAttachment } from '../config';
import { DRONE_PRESETS } from '../data/presets';

const PLATFORMS = [
  { id: 'FPV Freestyle (5")', desc: 'Agile acro, 6S punch, 4–7 min flight, ~650–750g AUW.' },
  { id: 'Cinematic / Cinewhoop', desc: '3.5"–4" prop guards, indoor safe, 3–5 min HD capture.' },
  { id: 'Long-Range (7"+)', desc: 'GPS rescue, Li-Ion endurance, 12–20+ min cruise.' },
  { id: 'Micro / Indoor Whoop', desc: 'Compact sub-250g or indoor-safe lightweight platform.' },
  { id: 'VTOL / Fixed-Wing (Drone Lab)', desc: 'ArduPilot quadplane, 60–120+ min survey endurance.' },
  { id: 'Heavy-Lift / Mapping Rig (Drone Lab)', desc: 'Pixhawk autopilot, 1–4 kg payload, survey/LiDAR.' },
];

const FORMATS = [
  'Ready-to-Fly (Complete + Tuned)',
  'Bind-and-Fly (BNF)',
  'Frame & Electronics Kit',
  'Lab Prototyping / R&D',
  'Repair / Tuning / Upgrade',
];

const VIDEO_SYSTEMS = [
  'DJI O3 / O4 Digital',
  'Walksnail Avatar',
  'Analog (Low latency)',
  'HDZero',
  'No FPV (LOS / Autonomous)',
  'Recommend for me',
];

const RADIO_LINKS = [
  'ELRS 2.4GHz',
  'ELRS 900MHz',
  'TBS Crossfire',
  'SIYI / Telemetry Link',
  'Recommend for me',
];

const FLIGHT_GOALS = [
  '3–5 min smooth ducted flight',
  '5–7 min agile freestyle',
  '15–20+ min Li-Ion endurance',
  '25–40 min payload mission',
  '60–120 min long-range survey',
];

const BUDGETS = [
  'Under ₹18,000',
  '₹18,000 – ₹35,000',
  '₹35,000 – ₹75,000',
  '₹75,000+ (Custom / Lab)',
  'Need quote estimate first',
];

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const ALLOWED_EXT = /\.(jpg|jpeg|png|webp|pdf|stl|obj|3mf|step|stp)$/i;

export default function DroneQuoteWizard({ initialPlatform = '', initialPreset = '' }) {
  const matchedPreset = DRONE_PRESETS.find((p) => p.id === initialPreset) || null;

  const [step, setStep] = useState(1);
  const [selectedPresetId, setSelectedPresetId] = useState(matchedPreset?.id || '');
  const [platform, setPlatform] = useState(
    matchedPreset?.platform || initialPlatform || PLATFORMS[0].id,
  );
  const [format, setFormat] = useState(matchedPreset?.format || FORMATS[0]);
  const [video, setVideo] = useState(matchedPreset?.video || VIDEO_SYSTEMS[0]);
  const [radio, setRadio] = useState(matchedPreset?.radio || RADIO_LINKS[0]);
  const [goal, setGoal] = useState(matchedPreset?.goal || FLIGHT_GOALS[1]);
  const [budget, setBudget] = useState(matchedPreset?.budget || BUDGETS[1]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');

  const [status, setStatus] = useState({ state: 'idle', message: '' });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!initialPreset) return;
    const preset = DRONE_PRESETS.find((p) => p.id === initialPreset);
    if (!preset) return;
    applyPreset(preset);
  }, [initialPreset]);

  function applyPreset(preset) {
    setSelectedPresetId(preset.id);
    setPlatform(preset.platform);
    setFormat(preset.format);
    setVideo(preset.video);
    setRadio(preset.radio);
    setGoal(preset.goal);
    setBudget(preset.budget);
  }

  const activePreset = DRONE_PRESETS.find((p) => p.id === selectedPresetId) || null;
  const isLabBuild =
    platform.includes('Drone Lab') || format === 'Lab Prototyping / R&D';

  const summaryText = useMemo(
    () =>
      [
        activePreset ? `Selected Package: ${activePreset.name}` : '',
        `Platform: ${platform}`,
        `Build Format: ${format}`,
        `Video System: ${video}`,
        `Radio / Link: ${radio}`,
        `Flight Goal: ${goal}`,
        `Target Budget: ${budget}`,
        notes.trim() ? `Notes: ${notes.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    [activePreset, platform, format, video, radio, goal, budget, notes],
  );

  function handleFileChange(e) {
    const picked = e.target.files?.[0];
    setFileError('');
    if (!picked) {
      setFile(null);
      return;
    }
    if (!ALLOWED_EXT.test(picked.name)) {
      setFileError('Supported files: JPG, PNG, WebP, PDF, STL, OBJ, 3MF, STEP.');
      return;
    }
    if (picked.size > MAX_FILE_BYTES) {
      setFileError('Please keep optional reference files under 2 MB (or share a Drive link in notes).');
      return;
    }
    setFile(picked);
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus({ state: 'sending', message: '' });

    const composedMessage = notes.trim()
      ? `${notes.trim()}\n\n[Quick Quote Specs]\n${summaryText}`
      : `Quick drone quote request:\n${summaryText}`;

    try {
      const attachments = file ? [await fileToAttachment(file)] : [];
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          interest: isLabBuild ? 'Drone labs / R&D' : 'Custom drone build',
          message: composedMessage,
          consent,
          website,
          specs: {
            ...(activePreset ? { 'Standard Package': activePreset.name } : {}),
            Platform: platform,
            'Build Format': format,
            'Video System': video,
            'Radio / Link': radio,
            'Flight Goal': goal,
            'Target Budget': budget,
          },
          attachments,
        }),
        signal: AbortSignal.timeout(25000),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Unable to send your quote request.');
      }
      setStatus({
        state: 'success',
        message:
          'Quote request received. Our builders have your specifications and will reply with pricing and parts breakdown.',
      });
      setFile(null);
    } catch (err) {
      setStatus({
        state: 'error',
        message:
          err.name === 'TimeoutError'
            ? 'The request timed out. Please try again or use WhatsApp.'
            : err.message || 'Connection problem. Please try again.',
      });
    }
  }

  return (
    <div id="quote" className="wizard-card">
      <div className="wizard-header">
        <div>
          <div className="eyebrow">
            <span /> SIMPLE 3-STEP QUOTE BUILDER
          </div>
          <h2>Choose a preset or customize your drone.</h2>
          <p>
            Pick a ready-made drone specification below to pre-fill everything in one click, or
            choose each requirement yourself. We reply with an exact build quote.
          </p>
        </div>
        <div className="wizard-progress" aria-label="Quote builder steps">
          {[
            [1, 'Platform'],
            [2, 'Specs & Budget'],
            [3, 'Send Quote'],
          ].map(([num, label]) => (
            <button
              key={num}
              type="button"
              className={`wizard-step-tab ${step === num ? 'active' : ''} ${step > num ? 'done' : ''}`}
              onClick={() => setStep(num)}
              aria-current={step === num ? 'step' : undefined}
            >
              <span>0{num}</span>
              <strong>{label}</strong>
            </button>
          ))}
        </div>
      </div>

      {step === 1 && (
        <div className="wizard-body">
          <div className="wizard-field-group">
            <label className="wizard-label">
              Quick-start with a predefined drone build (1-click auto-fill)
            </label>
            <div className="preset-strip">
              {DRONE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-chip ${selectedPresetId === preset.id ? 'selected' : ''}`}
                  aria-pressed={selectedPresetId === preset.id}
                  onClick={() => applyPreset(preset)}
                >
                  <strong>{preset.name}</strong>
                  <span>{preset.tagline}</span>
                </button>
              ))}
            </div>
            {activePreset && (
              <div className="preset-applied-bar">
                <div>
                  <Sparkles size={15} />
                  <span>
                    <strong>{activePreset.name}</strong> loaded ({activePreset.video} ·{' '}
                    {activePreset.radio} · {activePreset.goal}).
                  </span>
                </div>
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => setStep(3)}
                >
                  Skip to Step 3: Send Quote <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="wizard-field-group">
            <label className="wizard-label">1. Drone platform class</label>
            <div className="option-grid">
              {PLATFORMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`choice-tile ${platform === item.id ? 'selected' : ''}`}
                  aria-pressed={platform === item.id}
                  onClick={() => {
                    setSelectedPresetId('');
                    setPlatform(item.id);
                  }}
                >
                  <strong>{item.id}</strong>
                  <span>{item.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="wizard-field-group">
            <label className="wizard-label">2. What do you need from us?</label>
            <div className="pill-row">
              {FORMATS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`choice-pill ${format === f ? 'selected' : ''}`}
                  aria-pressed={format === f}
                  onClick={() => setFormat(f)}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="wizard-actions between wrap">
            <button type="button" className="button" onClick={() => setStep(2)}>
              Next: Specs & Budget <ArrowRight size={17} />
            </button>
            <button type="button" className="button button-secondary" onClick={() => setStep(3)}>
              Skip to Send Quote <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="wizard-body">
          <div className="wizard-two-col">
            <div className="wizard-field-group">
              <label className="wizard-label">Video / camera system</label>
              <div className="pill-row">
                {VIDEO_SYSTEMS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={`choice-pill ${video === v ? 'selected' : ''}`}
                    aria-pressed={video === v}
                    onClick={() => setVideo(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="wizard-field-group">
              <label className="wizard-label">Radio / telemetry link</label>
              <div className="pill-row">
                {RADIO_LINKS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`choice-pill ${radio === r ? 'selected' : ''}`}
                    aria-pressed={radio === r}
                    onClick={() => setRadio(r)}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="wizard-field-group">
              <label className="wizard-label">Flight time / mission goal</label>
              <div className="pill-row">
                {FLIGHT_GOALS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`choice-pill ${goal === g ? 'selected' : ''}`}
                    aria-pressed={goal === g}
                    onClick={() => setGoal(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="wizard-field-group">
              <label className="wizard-label">Target budget range</label>
              <div className="pill-row">
                {BUDGETS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={`choice-pill ${budget === b ? 'selected' : ''}`}
                    aria-pressed={budget === b}
                    onClick={() => setBudget(b)}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="wizard-actions between">
            <button type="button" className="button button-secondary" onClick={() => setStep(1)}>
              <ArrowLeft size={16} /> Back
            </button>
            <button type="button" className="button" onClick={() => setStep(3)}>
              Next: Contact & Send <ArrowRight size={17} />
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <form className="wizard-body" onSubmit={handleSubmit}>
          <div className="summary-banner">
            <div className="summary-head">
              <strong>Your build requirement summary</strong>
              <button type="button" className="text-btn" onClick={copySummary}>
                {copied ? (
                  <>
                    <Check size={14} /> Copied
                  </>
                ) : (
                  <>
                    <Copy size={14} /> Copy summary
                  </>
                )}
              </button>
            </div>
            <div className="summary-tags">
              {activePreset && <span>{activePreset.name}</span>}
              <span>{platform}</span>
              <span>{format}</span>
              <span>{video}</span>
              <span>{radio}</span>
              <span>{goal}</span>
              <span>{budget}</span>
            </div>
          </div>

          <div className="form-row">
            <label>
              Your name *
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                minLength={2}
                maxLength={100}
                required
              />
            </label>
            <label>
              Email address *
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                maxLength={254}
                required
              />
            </label>
          </div>

          <div className="form-row">
            <label>
              Phone / WhatsApp number <span>(recommended for fast quote)</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98..."
                maxLength={30}
              />
            </label>
            <label>
              Optional sketch, photo, or CAD file <span>(max 2 MB)</span>
              <div className="file-inline">
                <label className="file-trigger">
                  <Paperclip size={15} />
                  <span>{file ? file.name : 'Attach photo / STL / PDF'}</span>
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
          </div>

          <label>
            Extra notes, existing radio/goggles you own, or custom payload details
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Example: I already have a Radiomaster Pocket ELRS and want this tuned Ready-to-Fly..."
              maxLength={4000}
              rows={4}
            />
          </label>

          <div className="honeypot" aria-hidden="true">
            <label>
              Leave blank
              <input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </label>
          </div>

          <label className="consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              required
            />
            <span>
              I agree to be contacted with a quote for this build and have read the{' '}
              <Link to="/privacy">privacy policy</Link>.
            </span>
          </label>

          <div className="wizard-actions between wrap">
            <button type="button" className="button button-secondary" onClick={() => setStep(2)}>
              <ArrowLeft size={16} /> Back
            </button>
            <div className="submit-cluster">
              {WHATSAPP_URL && (
                <a
                  href={buildWhatsAppChatUrl(
                    `Hi SARVFPV, I'd like a quote for a custom drone build:\n${summaryText}`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="button button-secondary"
                >
                  <MessageCircle size={16} /> Send via WhatsApp
                </a>
              )}
              <button className="button" type="submit" disabled={status.state === 'sending'}>
                {status.state === 'sending' ? 'Sending request…' : 'Send & Get Quote'}
                <Send size={16} />
              </button>
            </div>
          </div>

          {status.message && (
            <div
              role={status.state === 'error' ? 'alert' : 'status'}
              aria-live="polite"
              className={`form-status ${status.state}`}
            >
              {status.message}
            </div>
          )}
        </form>
      )}
    </div>
  );
}
