import { useCallback, useEffect, useRef, useState, useMemo } from 'react'
import { Client } from '@gradio/client'
import { LINK_URL, POLL_MS, STALE_MIN, MAX_CHARS, originalNameFor } from './config.js'
import { mockAsk } from './mock.js'

// ?mock in the URL: a fake backend that streams canned replies (to try the UI without the Kaggle session)
const MOCK = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('mock')

const EMPTY = { text: '', tokens: 0, done: false, hit_limit: false, certainty: null, tok_per_s: null }

// Finds the live Kaggle backend (v5) through link.json. Chat mode holds a conversation via /chat_stream; one-shot uses /stream.
// Each model only sees its OWN earlier replies (plus the shared user messages).
export function useBackend() {
  const [link, setLink] = useState(MOCK
    ? { state: 'online', url: 'mock', updated: new Date().toISOString(), sizes: ['9B', '4B'], models: { '9B': 'CWH+-I 9B', '4B': 'CWH+-D 4B' } }
    : { state: 'checking', url: null, updated: null })
  // Model size (v9.1 backends serve 9B and 4B; older ones serve one size and get no size field at all)
  const [size, setSizeState] = useState(() => { try { return localStorage.getItem('size') } catch { return null } })
  const saved = useRef(loadSaved())                 // the chat you were in before a reload (this browser only)
  const [names, setNamesState] = useState(() => saved.current?.names || lastNames())   // from the backend (link.json or replies)
  const setNames = upd => setNamesState(n => {                                         // remember the last model seen
    const v = typeof upd === 'function' ? upd(n) : upd
    try { if (v?.ours) localStorage.setItem('last_names', JSON.stringify(v)) } catch { /* storage off */ }
    return v
  })
  const [turns, setTurns] = useState(saved.current?.turns || [])            // [{ user, original, ours }]
  const [mode, setModeState] = useState(saved.current?.mode || 'chat')     // chat: each model sees its own history | single: every message starts fresh
  const convId = useRef(saved.current?.id || newId())
  const [phase, setPhase] = useState('idle')        // idle | connecting | queued | streaming | done | error
  const [queuePos, setQueuePos] = useState(null)
  const [error, setError] = useState(null)
  const client = useRef({ url: null, promise: null })
  const current = useRef(null)                      // { job, finish } of the running request, for Stop
  const [warm, setWarm] = useState(false)           // true once a reply has arrived from this backend (no more "connecting")

  const check = useCallback(async () => {
    if (MOCK) return
    try {
      const r = await fetch(`${LINK_URL}?t=${Date.now()}`, { cache: 'no-store' })
      if (!r.ok) throw new Error(String(r.status))
      const info = await r.json()
      const fresh = info.updated && (Date.now() - new Date(info.updated)) / 60000 < STALE_MIN
      if (info.status === 'online' && info.url && fresh) {
        const sizes = Array.isArray(info.sizes) && info.sizes.length ? info.sizes : null
        setLink({ state: 'online', url: info.url, updated: info.updated, sizes, models: info.models || null })
        if (!sizes && info.ours_variant) setNames(n => (n.ours === info.ours_variant ? n : { ours: info.ours_variant, original: originalNameFor(info.ours_variant) }))
      }
      else setLink({ state: 'offline', url: null, updated: info.updated || null })
    } catch {
      setLink(l => (l.state === 'online' ? l : { state: 'offline', url: null, updated: null }))
    }
  }, [])

  useEffect(() => { check(); const t = setInterval(check, POLL_MS); return () => clearInterval(t) }, [check])


  const getClient = useCallback(url => {
    if (client.current.url !== url) {
      client.current = { url, promise: Client.connect(url, { events: ['data', 'status'] }) }
      client.current.promise.catch(() => { client.current = { url: null, promise: null } })
    }
    return client.current.promise
  }, [])

  // Sizes saved inside the chat on screen (chats made with every size answering keep each size's replies),
  // so a saved chat can still flip 4B / 9B while the GPUs are offline.
  const inChat = useMemo(() => {
    const models = {}
    for (const t of turns) for (const [k, v] of Object.entries(t.bySize || {})) if (!models[k]) models[k] = v?.ours_variant || ''
    return { sizes: Object.keys(models), models }
  }, [turns])
  const viewSizes = link.sizes || (inChat.sizes.length > 1 ? inChat.sizes : null)
  const viewModels = link.models || inChat.models
  const effSize = viewSizes ? (viewSizes.includes(size) ? size : viewSizes[0]) : null
  const allMode = !!(link.sizes && link.sizes.length > 1)   // every size answers each message; the toggle only changes the view
  useEffect(() => {                                 // the column labels follow the chosen size straight away
    const v = effSize && viewModels?.[effSize]
    if (v) setNames(n => (n.ours === v ? n : { ours: v, original: originalNameFor(v) }))
  }, [effSize, viewModels]) // eslint-disable-line react-hooks/exhaustive-deps
  const setSize = useCallback(s => { if (current.current && !allMode) return; setSizeState(s); try { localStorage.setItem('size', s) } catch { /* storage off */ } }, [allMode])

  const setLast = upd => setTurns(ts => ts.length ? [...ts.slice(0, -1), { ...ts[ts.length - 1], ...upd }] : ts)

  const ask = useCallback(async (text, baseSys) => {
    const msg = (text || '').trim().slice(0, MAX_CHARS)
    if (!msg || link.state !== 'online') return
    const prior = mode === 'chat' ? turns : []         // one-shot: no history
    const pairFor = (t, sz) => (sz && t.bySize?.[sz]) || t     // each model sees its OWN earlier replies
    const hist = sz => {
      const h = { original: [], ours: [] }
      for (const t of prior) {
        const p = pairFor(t, sz)
        if (!p.original?.text && !p.ours?.text) continue          // a failed turn adds nothing
        h.original.push({ role: 'user', content: t.user }, { role: 'assistant', content: p.original.text })
        h.ours.push({ role: 'user', content: t.user }, { role: 'assistant', content: p.ours.text })
      }
      return h
    }
    const history = allMode ? Object.fromEntries(link.sizes.map(sz => [sz, hist(sz)])) : hist(null)
    const reqSize = allMode ? 'ALL' : effSize
    const turnIndex = prior.length
    setError(null); setQueuePos(null); setPhase('connecting')
    setTurns(ts => [...(mode === 'chat' ? ts : []), { user: msg, original: EMPTY, ours: EMPTY }])
    if (MOCK) {
      const stopped = await new Promise(resolve => {
        const job = mockAsk(msg, reqSize, d => {
          if (current.current?.job !== job) return
          setPhase('streaming'); setWarm(true); setLast({ original: d.original, ours: d.ours, ...(d.sizes ? { bySize: d.sizes } : {}) })
          if (d.ours_variant) setNames({ ours: d.ours_variant, original: originalNameFor(d.ours_variant) })
        }, () => resolve(false))
        current.current = { job, finish: () => resolve(true) }
      })
      current.current = null; setPhase(stopped ? 'stopped' : 'done'); return
    }
    try {
      const c = await getClient(link.url)
      // Backend v5: chat mode -> /chat_stream with history; one-shot -> /stream (logged as a single message).
      const multi = mode === 'chat'
      const job = multi
        ? c.submit('/chat_stream', {
            user_text: msg, base_sys: !!baseSys, history_json: JSON.stringify(history),
            conversation_id: convId.current, turn: turnIndex, ...(reqSize ? { size: reqSize } : {}),
          })
        : c.submit('/stream', { user_text: msg, base_sys: !!baseSys, ...(reqSize ? { size: reqSize } : {}) })
      const stopped = await new Promise((resolve, reject) => {
        current.current = { job, finish: () => resolve(true) }
        // Consume in the background and settle on "complete": never `break` out of this loop (the client hangs on return()).
        ;(async () => {
          for await (const ev of job) {
            if (current.current?.job !== job) continue   // stopped or replaced: ignore late events
            if (ev.type === 'data') {
              const d = ev.data?.[0]
              if (d?.error) { reject(new Error(d.error)); continue }
              if (d?.original) { setPhase('streaming'); setWarm(true); setLast({ original: d.original, ours: d.ours, ...(d.sizes ? { bySize: d.sizes } : {}) }) }
              if (d?.ours_variant && !d.sizes) setNames(n => n.ours === d.ours_variant ? n : { ours: d.ours_variant, original: originalNameFor(d.ours_variant) })
            } else if (ev.type === 'status') {
              if (ev.stage === 'pending' && typeof ev.position === 'number' && ev.position > 0) { setPhase('queued'); setQueuePos(ev.position) }
              else if (ev.stage === 'generating') setPhase('streaming')
              else if (ev.stage === 'error') reject(new Error(ev.message || 'The backend reported an error.'))
              else if (ev.stage === 'complete') resolve(false)
            }
          }
        })().catch(reject)
      })
      current.current = null
      setPhase(stopped ? 'stopped' : 'done')
    } catch (e) {
      current.current = null
      setPhase('error'); setWarm(false); setError(e?.message || 'Could not reach the backend.')
      client.current = { url: null, promise: null }
      check()
    }
  }, [link, getClient, check, turns, mode, effSize, allMode])

  const clearChat = useCallback(() => { if (current.current) return; setTurns([]); setError(null); setPhase('idle'); convId.current = newId() }, [])
  // Open a saved conversation (from the chat list) and keep chatting in it: later turns are logged under the same id.
  const loadConversation = useCallback((ts, id, variant) => {
    if (current.current) return
    setModeState('chat'); setTurns(ts); setError(null); setPhase('idle'); convId.current = id || newId()
    if (variant) setNames({ ours: variant, original: originalNameFor(variant) })
    if (variant) {                                  // continue / view a saved chat on the size it was made with, if available
      const s = /9B/i.test(variant) ? '9B' : '4B'
      if (!link.sizes || link.sizes.includes(s)) { setSizeState(s); try { localStorage.setItem('size', s) } catch { /* storage off */ } }
    }
  }, [link.sizes])
  const setMode = useCallback(m => { if (current.current) return; setModeState(m); clearChat() }, [clearChat])

  // Stop: cancel on the server too (frees the GPUs for the next visitor), keep what was written so far.
  const stop = useCallback(() => {
    const cur = current.current
    if (!cur) return
    current.current = null                           // from now on, late events from this job are ignored
    cur.finish()                                     // settle first, so the cancel's own error can't count as a failure
    try { Promise.resolve(cur.job.cancel()).catch(() => {}) } catch { /* already finished */ }
  }, [])

  const busy = phase === 'connecting' || phase === 'queued' || phase === 'streaming'
  useEffect(() => {                                 // save the chat once a reply settles, so a reload reopens it
    if (busy) return
    try {
      if (turns.length) localStorage.setItem(SAVE_KEY, JSON.stringify({ id: convId.current, turns, mode, names }))
      else localStorage.removeItem(SAVE_KEY)
    } catch { /* private mode / storage off: reload just starts fresh */ }
  }, [turns, busy, mode, names])
  // with several sizes the labels simply follow the chosen size (the backend's names per size, from link.json)
  const shownNames = effSize && viewModels?.[effSize] ? { ours: viewModels[effSize], original: originalNameFor(viewModels[effSize]) } : names
  return { link, names: shownNames, size: effSize, setSize, allMode, sizes: link.sizes || [], viewSizes: viewSizes || [], models: link.models || {}, warm, turns, phase, queuePos, error, busy, ask, stop, clearChat, loadConversation, convId: convId.current, mode, setMode }
}

function lastNames() {
  try { return JSON.parse(localStorage.getItem('last_names') || 'null') || { original: null, ours: null } }
  catch { return { original: null, ours: null } }
}

const SAVE_KEY = 'current_chat'
function loadSaved() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null')
    if (!d || !Array.isArray(d.turns) || !d.turns.length) return null
    const fin = s => ({ ...s, done: true })          // a reply cut by the reload counts as finished
    const finPair = p => ({ ...p, original: fin(p.original), ours: fin(p.ours) })
    return { ...d, turns: d.turns.map(t => ({ ...finPair(t), ...(t.bySize ? { bySize: Object.fromEntries(Object.entries(t.bySize).map(([k, v]) => [k, finPair(v)])) } : {}) })) }
  } catch { return null }
}

function newId() {
  try { return crypto.randomUUID() } catch { return `c-${Date.now()}-${Math.random().toString(36).slice(2, 10)}` }
}

export function ago(iso) {
  if (!iso) return null
  const m = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000))
  if (m < 60) return `${m} min ago`
  if (m < 2880) return `${Math.round(m / 60)} h ago`
  return `${Math.round(m / 1440)} days ago`
}
