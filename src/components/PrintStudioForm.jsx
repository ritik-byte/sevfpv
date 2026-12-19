import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Check,
  Copy,
  Image as ImageIcon,
  MessageCircle,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { WHATSAPP_URL, buildWhatsAppChatUrl, fileToAttachment } from '../config';
import { PRINT_PRESETS } from '../data/presets';

const StlPreview = lazy(() => import('./StlPreview'));

const PRINT_CATEGORIES = [
  'Decorative / Custom Gift / Desk Art',
  'Drone Mount / Canopy / TPU Bumper',
  'Functional Bracket / Enclosure',
  'Prototype / Replacement Part',
];

const MATERIALS = [
  'PLA / Matte PLA (Decorative & crisp finish)',
  'PETG (Strong & heat-resistant)',
  'TPU 95A (Flexible drone mounts)',
  'ABS / ASA (Outdoor & UV-resistant)',
  'PA-CF Carbon Nylon (Structural)',
  'Recommend best material',
];

const COLORS = [
  'Matte Black',
  'Signal Orange',
  'Clean White',
  'Graphite Grey',
  'Custom / Multi-color (describe below)',
];

const MAX_FILE_BYTES = 2.4 * 1024 * 1024;
const MODEL_EXT = /\.(stl|obj|3mf|step|stp)$/i;
const PHOTO_EXT = /\.(jpg|jpeg|png|webp|pdf)$/i;

export default function PrintStudioForm({ initialPreset = '', initialMode = '' }) {
  const matchedPreset = PRINT_PRESETS.find((p) => p.id === initialPreset) || null;

  const [selectedPresetId, setSelectedPresetId] = useState(matchedPreset?.id || '');
  const [mode, setMode] = useState(
    initialMode === 'model' || initialMode === 'photo'
      ? initialMode
      : matchedPreset?.mode || 'photo',
  );
  const [category, setCategory] = useState(matchedPreset?.category || PRINT_CATEGORIES[0]);
  const [material, setMaterial] = useState(matchedPreset?.material || MATERIALS[0]);
  const [color, setColor] = useState(matchedPreset?.color || COLORS[0]);
  const [quantity, setQuantity] = useState('1');
  const [dimensions, setDimensions] = useState(matchedPreset?.dimensions || '');
  const [driveLink, setDriveLink] = useState('');

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [fileError, setFileError] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState(matchedPreset?.sampleNote || '');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState({ state: 'idle', message: '' });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!initialPreset && !initialMode) return;
    const preset = PRINT_PRESETS.find((p) => p.id === initialPreset);
    if (preset) {
      applyPreset(preset, initialMode);
    } else if (initialMode === 'model' || initialMode === 'photo') {
      setMode(initialMode);
    }
  }, [initialPreset, initialMode]);

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function applyPreset(preset, overrideMode = '') {
    setSelectedPresetId(preset.id);
    const nextMode =
      overrideMode === 'model' || overrideMode === 'photo' ? overrideMode : preset.mode;
    if (nextMode !== mode) {
      setMode(nextMode);
      setFile(null);
      setFileError('');
    }
    setCategory(preset.category);
    setMaterial(preset.material);
    setColor(preset.color);
    setDimensions(preset.dimensions);
    if (!notes.trim() || PRINT_PRESETS.some((p) => p.sampleNote === notes.trim())) {
      setNotes(preset.sampleNote);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setFile(null);
    setFileError('');
  }

  function handleFileChange(e) {
    const picked = e.target.files?.[0];
    setFileError('');
    if (!picked) {
      setFile(null);
      return;
    }
    const valid = mode === 'model' ? MODEL_EXT.test(picked.name) : PHOTO_EXT.test(picked.name);
    if (!valid) {
      setFileError(
        mode === 'model'
          ? 'Please select a 3D file (.stl, .obj, .3mf, .step, .stp).'
          : 'Please select a photo or sketch (.jpg, .png, .webp, .pdf).',
      );
      return;
    }
    if (picked.size > MAX_FILE_BYTES) {
      setFileError(
        'File is over 2.4 MB. For larger CAD files, paste a Google Drive / WeTransfer link in the link box below.',
      );
      return;
    }
    setFile(picked);
  }

  const isStl = Boolean(file && /\.stl$/i.test(file.name));

  const summaryText = useMemo(
    () =>
      [
        `Service: ${mode === 'model' ? 'Print from my 3D file' : 'Custom 3D CAD design + print from photo/idea'}`,
        `Category: ${category}`,
        `Material: ${material}`,
        `Color / Finish: ${color}`,
        `Quantity: ${quantity || '1'}`,
        dimensions ? `Target Size: ${dimensions}` : '',
        file ? `Attached File: ${file.name}` : '',
        driveLink ? `File Link: ${driveLink}` : '',
        notes.trim() ? `Details: ${notes.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    [mode, category, material, color, quantity, dimensions, file, driveLink, notes],
  );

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
      ? `${notes.trim()}\n\n[3D Design & Print Specs]\n${summaryText}`
      : `3D design & print quote request:\n${summaryText}`;

    if (composedMessage.trim().length < 20) {
      setStatus({
        state: 'error',
        message: 'Please tell us a little more about what you want designed or printed.',
      });
      return;
    }

    try {
      const attachments = file ? [await fileToAttachment(file)] : [];
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          interest: '3D design & print',
          message: composedMessage,
          consent,
          website,
          specs: {
            'Request Mode':
              mode === 'model' ? 'Uploaded 3D Model' : 'Reference Photo / Custom CAD Design',
            Category: category,
            Material: material,
            Color: color,
            Quantity: quantity || '1',
            'Target Dimensions': dimensions || 'Standard / To discuss',
            'External File Link': driveLink || 'None',
          },
          attachments,
        }),
        signal: AbortSignal.timeout(25000),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Unable to submit your 3D print request.');
      }
      setStatus({
        state: 'success',
        message:
          '3D print & design request sent. We will review your file/reference and reply with a quote and lead time.',
      });
      setFile(null);
    } catch (err) {
      setStatus({
        state: 'error',
        message:
          err.name === 'TimeoutError'
            ? 'The upload timed out. Try a smaller file or share a Drive link.'
            : err.message || 'Connection problem. Please try again.',
      });
    }
  }

  return (
    <form className="print-studio-form" onSubmit={handleSubmit}>
      <div className="wizard-field-group">
        <label className="wizard-label">
          Step 1 — Pick a predefined 3D print type (auto-fills material & settings)
        </label>
        <div className="preset-strip four">
          {PRINT_PRESETS.map((preset) => (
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
      </div>

      <label className="wizard-label">
        Step 2 — Choose how you want to send your design
      </label>
      <div className="mode-switch" role="tablist" aria-label="Choose 3D upload option">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'photo'}
          className={mode === 'photo' ? 'active' : ''}
          onClick={() => switchMode('photo')}
        >
          <ImageIcon size={18} />
          <div>
            <strong>Option 1: Upload a Photo or Sketch</strong>
            <span>We model the 3D design from your photo & print it</span>
          </div>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'model'}
          className={mode === 'model' ? 'active' : ''}
          onClick={() => switchMode('model')}
        >
          <Box size={18} />
          <div>
            <strong>Option 2: Upload Your 3D File</strong>
            <span>Ready STL, OBJ, 3MF or STEP file for precision printing</span>
          </div>
        </button>
      </div>

      <div className="upload-dropzone">
        <label className="dropzone-label">
          <Upload size={22} />
          <div>
            <strong>
              {file
                ? `Selected: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`
                : mode === 'model'
                  ? 'Click to upload your 3D file (.STL, .OBJ, .3MF, .STEP)'
                  : 'Click to upload your reference photo or sketch (.JPG, .PNG, .WEBP, .PDF)'}
            </strong>
            <span>
              {mode === 'model'
                ? 'STL files automatically show an interactive 3D preview below · Max 2.4 MB direct upload'
                : 'Send a photo of a decorative piece, gift idea, desk item, or drone part · Max 2.4 MB'}
            </span>
          </div>
          <input
            type="file"
            accept={
              mode === 'model'
                ? '.stl,.obj,.3mf,.step,.stp'
                : '.jpg,.jpeg,.png,.webp,.pdf'
            }
            onChange={handleFileChange}
          />
        </label>
        {file && (
          <button
            type="button"
            className="file-clear"
            aria-label="Remove uploaded file"
            onClick={() => setFile(null)}
          >
            <X size={16} />
          </button>
        )}
      </div>
      {fileError && <p className="field-error">{fileError}</p>}

      {previewUrl && (
        <div className="photo-preview-box">
          <img src={previewUrl} alt="Uploaded reference preview" />
          <div>
            <strong>Reference photo attached</strong>
            <p>Our CAD designer will use this image along with your notes and target size to create your 3D model.</p>
          </div>
        </div>
      )}

      {isStl && (
        <Suspense fallback={<div className="stl-preview-box">Loading 3D STL preview…</div>}>
          <StlPreview file={file} />
        </Suspense>
      )}

      <div className="form-row">
        <label>
          What are we making? *
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {PRINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Material *
          <select value={material} onChange={(e) => setMaterial(e.target.value)}>
            {MATERIALS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="form-row">
        <label>
          Preferred color / finish
          <select value={color} onChange={(e) => setColor(e.target.value)}>
            {COLORS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <div className="form-row compact">
          <label>
            Quantity
            <input
              type="number"
              min={1}
              max={500}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </label>
          <label>
            Target size <span>(optional)</span>
            <input
              value={dimensions}
              onChange={(e) => setDimensions(e.target.value)}
              placeholder="e.g. 12cm tall"
              maxLength={80}
            />
          </label>
        </div>
      </div>

      <label>
        Large file link <span>(optional — Google Drive / Dropbox / GrabCAD if file is over 2.4 MB)</span>
        <input
          type="url"
          value={driveLink}
          onChange={(e) => setDriveLink(e.target.value)}
          placeholder="https://drive.google.com/..."
          maxLength={280}
        />
      </label>

      <label>
        Describe your design, decorative style, or functional fit *
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={
            mode === 'model'
              ? 'Let us know infill strength, layer finish, or mounting tolerances if it is a drone/mechanical part…'
              : 'Describe what you want designed from your photo (e.g., custom hoodie desk organizer, name plate, GoPro mount for 5" frame)…'
          }
          minLength={5}
          maxLength={4000}
          rows={4}
          required
        />
      </label>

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

      <label>
        Phone / WhatsApp number <span>(optional, for quick design check-ins)</span>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+91 98..."
          maxLength={30}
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
          I agree to be contacted with a 3D design/printing quote and have read the{' '}
          <Link to="/privacy">privacy policy</Link>.
        </span>
      </label>

      <div className="wizard-actions between wrap">
        <button type="button" className="text-btn" onClick={copySummary}>
          {copied ? (
            <>
              <Check size={14} /> Specs copied
            </>
          ) : (
            <>
              <Copy size={14} /> Copy specs
            </>
          )}
        </button>
        <div className="submit-cluster">
          {WHATSAPP_URL && (
            <a
              href={buildWhatsAppChatUrl(
                `Hi SARVFPV, I want a quote for 3D Design & Printing:\n${summaryText}`,
              )}
              target="_blank"
              rel="noreferrer"
              className="button button-secondary"
            >
              <MessageCircle size={16} /> Send via WhatsApp
            </a>
          )}
          <button className="button" type="submit" disabled={status.state === 'sending'}>
            {status.state === 'sending' ? 'Uploading & sending…' : 'Request 3D Quote'}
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
  );
}
