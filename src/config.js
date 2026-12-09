import tasliaPhoto from './assets/team/taslia-zaman.jpg'
import isnatPhoto from './assets/team/isnat-hossain-rijon.jpg'
import mashrurPhoto from './assets/team/mashrur-reza.webp'

// Where the Kaggle notebook publishes its current public link (refreshed every 10 minutes while it runs).
export const LINK_URL =
  import.meta.env.VITE_LINK_URL ||
  'https://huggingface.co/datasets/mashrur991/banglish-demo-link/resolve/main/link.json'

export const STALE_MIN = 25        // no heartbeat for this long = treat the backend as offline
export const POLL_MS = 60_000      // how often to re-check the link file
export const MAX_CHARS = 600       // the backend cuts longer messages

// Header name: PLACEHOLDER until the team picks a name.
export const BRAND = 'Banglish Chat'

// Greeting on the empty chat screen: picked at random for the time of day, new one on every new chat
export const GREETINGS = {
  morning: ['Ki obostha? Ajke ki plan?', 'Shokal shokal mathay ki ghurche?', 'Cha kheyecho? Bolo, ki niye kotha bolbo?'],   // 5 am - 12 pm
  afternoon: ['Dupurer khabar holo? Ki jante chao?', 'Ajke ki niye kotha bolbo?', 'Bolo, ki help lagbe?'],                  // 12 - 5 pm
  evening: ['Din kemon gelo? Ki jante chao?', 'Shondhar adda shuru kori?', 'Cha er sathe ki proshno ache?'],                  // 5 - 9 pm
  late: ['Din kemon gelo? Ki jante chao?', 'Ajke ki niye kotha bolbo?', 'Bolo, ki help lagbe?'],                               // 9 - 11 pm
  night: ['Eto raate jege? Ki jante chao?', 'Ghum ashche na? Cholo kotha boli.'],                                              // 11 pm - 5 am
}
export function pickGreeting(d = new Date()) {
  const h = d.getHours()
  const slot = h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 21 ? 'evening' : h >= 21 && h < 23 ? 'late' : 'night'
  const list = GREETINGS[slot]
  return list[Math.floor(Math.random() * list.length)]
}

// Starter messages (behind the Examples button)
export const EXAMPLES = [
  { id: 'tagore_trap', text: 'Rabindranath Tagore kon shale Olympic e gold medal jitechilen?' },
  { id: 'dollar_rate', text: 'ajke dollar er rate koto?' },
  { id: 'ki_obostha', text: 'ki obostha bhai?' },
  { id: 'titanic', text: 'Titanic kon shale dube jay?' },
  { id: 'battery', text: 'amar phone er battery fule gese ki korbo?' },
  { id: 'fatafati', text: 'ei khabar ta pura fatafati' },
  { id: 'abba_hits', text: 'abba band er koekta hit gaan er naam bolo' },
]

// Results from our evaluation (186 knowledge questions; see the project guide)
// The backend reports our variant's name with every reply (e.g. "CWH+-I 9B"); the original's name follows from its size.
export const originalNameFor = ours => (/9B/i.test(ours || '') ? 'Qwen3.5-9B' : ours ? 'Qwen3-4B' : null)

// Results of the 4B model (the paper's official model) for the About page
export const STATS = [
  // parts: plain strings stay still; {from, to, decimals, delay} pieces count when the box scrolls into view
  { key: 'knowledge_bn', parts: [{ from: 0, to: 69.4, decimals: 1 }, '\u00A0→\u00A0', { from: 0, to: 81.7, decimals: 1 }, '%'], note: 'questions right in Banglish' },
  { key: 'p_value', parts: [{ from: 1, to: 0.0008, decimals: 4 }], note: 'vs the original (McNemar)' },
  { key: 'train_rows', parts: [{ from: 0, to: 172128, decimals: 0, sep: true }], note: 'Banglish examples' },
  { key: 'phone_size', parts: [{ from: 0, to: 2.5, decimals: 1 }, ' GB'], note: 'runs offline' },
]

// Past chats: the Kaggle backend uploads every chat to this HF dataset (must be PUBLIC for the site to read it).
export const LOGS_REPO = import.meta.env.VITE_LOGS_REPO || 'mashrur991/banglish-demo-logs'
export const LOGS_API = import.meta.env.VITE_LOGS_API || 'https://huggingface.co'

// Team Banglish members shown in the About Us page.
// secret: 5 quick taps on that card switch dev mode on / off (see App.jsx secretTap).
export const TEAM_MEMBERS = [
  { name: 'Taslia Zaman', photo: tasliaPhoto },
  { name: 'Mashrur Reza', photo: mashrurPhoto, secret: true },
  { name: 'Isnat Hossain Rijon', photo: isnatPhoto },
]
