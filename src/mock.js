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
const R4 = {                                      // what the 4B pair says (canned)
  original: 'Mujhe nahi pata bhai, aap kya poochna chahte hain? Kuch aur batao.',
  ours: 'Ami bhalo achi, tumi kemon acho? Kichu jante chaile bolo.',
}

export function mockAsk(msg, size, onData, onDone) {
  const r = REPLIES[n++ % REPLIES.length]
  const job = { stopped: false }
  const len = [0, 0], speed = [9, 6]                      // characters per tick: the original is a bit faster
  const tick = () => {
    if (job.stopped) return
    for (const i of [0, 1]) len[i] = Math.min([r.original, r.ours][i].length, len[i] + speed[i])
    const side = (t, l) => ({ text: t.slice(0, l), tokens: Math.round(l / 4), done: l >= t.length, hit_limit: false,
                              certainty: null, tok_per_s: 7.4 })
    const nine = { original: side(r.original, len[0]), ours: side(r.ours, len[1]), ours_variant: 'CWH+-I 9B' }
    const four = { original: side(R4.original, Math.min(R4.original.length, len[0])), ours: side(R4.ours, Math.min(R4.ours.length, len[1])), ours_variant: 'CWH+-D 4B' }
    if (size === 'ALL') onData({ sizes: { '9B': nine, '4B': four }, original: nine.original, ours: nine.ours, all_done: false, ours_variant: 'CWH+-I 9B', size: 'ALL' })
    else onData({ ...(size === '4B' ? four : nine), all_done: false })
    if (len[0] >= r.original.length && len[1] >= r.ours.length) onDone()
    else setTimeout(tick, 200)
  }
  setTimeout(tick, 600)
  job.cancel = () => { job.stopped = true }
  return job
}

// Fake public chat log for ?mock (same shape as the backend's log lines)
export function mockLog() {
  const now = Date.now(), H = 3_600_000
  const t = h => new Date(now - h * H).toISOString()
  const side = text => ({ text, tokens: Math.round(text.length / 4), hit_limit: false, finished: true, certainty: null })
  const row = (h, msg, o, u, conv, turn) => ({ time: t(h), source: 'website-chat', message: msg, original: side(o), ours: side(u),
    ours_variant: 'CWH+-I 9B', conversation_id: conv, turn })
  return [
    row(0.5, 'Bangladesh er jatiyo kobi ke?', 'বাংলাদেশের জাতীয় কবি কাজী নজরুল ইসলাম।', '[Interpretation]: Who is the national poet of Bangladesh?\n[Banglish reply]: Bangladesh er jatiyo kobi holen Kazi Nazrul Islam.', 'm1', 0),
    row(0.4, 'uni kon shale jonmogrohon koren?', 'তিনি ১৮৯৯ সালে জন্মগ্রহণ করেন।', '[Interpretation]: In which year was he born?\n[Banglish reply]: Kazi Nazrul Islam 1899 shale jonmogrohon koren.', 'm1', 1),
    row(3, 'ajke dollar er rate koto?', 'আজকের ডলারের রেট প্রায় ১২০ টাকা।', '[Interpretation]: What is the dollar rate today?\n[Banglish reply]: Amar kache live data nei, tai ajker rate bolte parbo na. Bank er website check korun.', 'm2', 0),
    row(27, 'mama tore marum', 'মামা তোমাকে মারবো?', '[Interpretation]: The user is expressing anger towards someone.\n[Banglish reply]: Rag kore kichu korben na bhai, ki hoyeche bolen?', 'm3', 0),
    row(80, 'amar phone er battery fule gese ki korbo?', 'ব্যাটারি ফুলে গেলে...', '[Interpretation]: My phone battery is swollen, what should I do?\n[Banglish reply]: Battery fule gele phone ar use korben na, repair shop e niye jan.', 'm4', 0),
    row(400, 'Titanic kon shale dube jay?', 'টাইটানিক ১৯১২ সালে ডুবে যায়।', '[Interpretation]: In which year did the Titanic sink?\n[Banglish reply]: Titanic 1912 shale dube jay.', 'm5', 0),
  ]
}
