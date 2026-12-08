// Fake backend for ?mock: streams two canned replies in small bursts, like the real one (~5 updates per second).
const REPLIES = [
  {
    original: 'আমি ভালো আছি, ধন্যবাদ! আপনি কেমন আছেন?\n\nকিছু জানতে চান বা কোনো সাহায্যের প্রয়োজন আছে কি?',
    ours: '[Interpretation]: How are you doing?\n[Banglish reply]: Ami bhalo achi, dhonnobad! Apni kemon achen? Kono kichu jante chaile bolben.',
  },
  {
    original: 'অবশ্যই! ABBA-র কিছু জনপ্রিয় গান:\n\n* **Dancing Queen**\n* **Mamma Mia**\n* **Waterloo**\n\nআরও জানতে চাইলে বলবেন।',
    ours: "[Interpretation]: Name a few hit songs by the band ABBA.\n[Banglish reply]: ABBA er onek hit gaan ache, jemon **Dancing Queen**, **Mamma Mia** ar **Waterloo**. Eigulo ekhono shobai khub pochondo kore.",
  },
]
let n = 0

export function mockAsk(msg, onData, onDone) {
  const r = REPLIES[n++ % REPLIES.length]
  const job = { stopped: false }
  const len = [0, 0], speed = [9, 6]                      // characters per tick: the original is a bit faster
  const tick = () => {
    if (job.stopped) return
    for (const i of [0, 1]) len[i] = Math.min([r.original, r.ours][i].length, len[i] + speed[i])
    const side = (t, l) => ({ text: t.slice(0, l), tokens: Math.round(l / 4), done: l >= t.length, hit_limit: false,
                              certainty: null, tok_per_s: 7.4 })
    onData({ original: side(r.original, len[0]), ours: side(r.ours, len[1]), all_done: false, ours_variant: 'CWH+-I 9B' })
    if (len[0] >= r.original.length && len[1] >= r.ours.length) onDone()
    else setTimeout(tick, 200)
  }
  setTimeout(tick, 600)
  job.cancel = () => { job.stopped = true }
  return job
}
