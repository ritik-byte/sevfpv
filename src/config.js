export const BYTELAB_URL = 'https://www.bytelab.in.net/';
export const STORE_URL = 'https://servfpv.store';

const rawWhatsappUrl =
  import.meta.env.VITE_WHATSAPP_URL || 'https://chat.whatsapp.com/Hm6MfoIrKvgEyg4edTZJqo';

export const WHATSAPP_URL = /^https:\/\/(chat\.whatsapp\.com|wa\.me)\//.test(rawWhatsappUrl)
  ? rawWhatsappUrl
  : '';

const rawNumber = (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/[^\d]/g, '');
export const WHATSAPP_NUMBER = rawNumber.length >= 8 ? rawNumber : '';

export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || '';

export function buildWhatsAppChatUrl(text) {
  if (WHATSAPP_NUMBER) {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }
  return WHATSAPP_URL;
}

export async function fileToAttachment(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return {
    name: file.name,
    type: file.type || 'application/octet-stream',
    contentBase64: btoa(binary),
  };
}

export const GALLERY_ITEMS = [
  {
    src: '/images/vtol-lab.jpg',
    alt: 'White VTOL quadplane prototype positioned on an outdoor test surface',
    tag: 'DRONE LABS · VTOL R&D',
    title: 'Hybrid VTOL quadplane prototype',
    caption: 'Vertical-takeoff and fixed-wing cruise integration tested in our Drone Labs.',
  },
  {
    src: '/images/heavylift-quad.jpg',
    alt: 'Carbon-fiber heavy-lift quadcopter with flight controller, GPS mast and large carbon propellers',
    tag: 'CUSTOM LAB BUILD · AUTONOMOUS',
    title: 'Carbon heavy-lift & mapping rig',
    caption: 'Pixhawk-class autopilot, GPS telemetry, and carbon props tuned for payload missions.',
  },
  {
    src: '/images/fpv-fleet.jpg',
    alt: 'Five custom-built FPV drones ranging from tinywhoop and micro frames to 5-inch freestyle and 7-inch long-range',
    tag: 'FPV FLEET · ALL SIZES',
    title: 'Micro to 7-inch custom FPV lineup',
    caption: 'Tinywhoops, 2.5" micros, 5" freestyle rigs, and 7" long-range frames built to order.',
  },
  {
    src: '/images/fpv-hover.jpg',
    alt: '5-inch carbon FPV drone hovering outdoors with spinning green propellers and LiPo battery strapped',
    tag: 'FIELD TESTED · FREESTYLE',
    title: '5-inch freestyle flight tuning',
    caption: 'Every custom build goes through bench verification and live hover/PID checks.',
  },
  {
    src: '/images/3d-hoodie-holder.jpg',
    alt: 'Custom 3D printed black hoodie-shaped desk pen organizer holding colorful pens',
    tag: '3D DESIGN & DECORATIVE PRINT',
    title: 'Custom hoodie desk organizer',
    caption: 'Decorative and lifestyle 3D prints crafted from 3D models or photo references.',
  },
  {
    src: '/images/fpv-bench-collage.jpg',
    alt: 'FPV drone assembly views on workbench alongside Radiomaster radio box and FPV goggles',
    tag: 'BENCH TO AIR · FULL SETUP',
    title: 'Bench assembly & FPV gear pairing',
    caption: 'Frame build, radio binding, and goggle setup prepared as one ready-to-fly package.',
  },
];
