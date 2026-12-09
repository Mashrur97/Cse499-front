import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { listSessions, loadSession, loadHidden, loadTitles, adminCall } from './components/PastChats.jsx'
import { chatId } from './chatId.js'
import { mockLog } from './mock.js'

const MOCK = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('mock')

const SESSIONS_PER_LOAD = 6          // one log file per Kaggle session, newest first
const REFRESH_MS = 120_000

// The public chat log (every visitor's chats), grouped into conversations for the sidebar.
// Turns of one conversation share a conversation_id; a one-shot message is its own conversation. Newest first.
// Dev mode sees hidden chats too (marked), and can hide / unhide them.
export function usePublicChats(dev) {
  const [chats, setChats] = useState([])
  const [hidden, setHidden] = useState(() => new Set())
  const [titles, setTitles] = useState({})                       // set by the admin for everyone
  const [mine, setMine] = useState(() => { try { return JSON.parse(localStorage.getItem('my_titles') || '{}') } catch { return {} } })
  const [sessions, setSessions] = useState([])
  const [upTo, setUpTo] = useState(0)
  const [state, setState] = useState('loading')                 // loading | ready | private | error
  const [pending, setPending] = useState(null)
  const [adminErr, setAdminErr] = useState('')
  const alive = useRef(true)

  const load = useCallback(async (count) => {
    if (MOCK) { setChats(c => (c.length ? c : mockLog())); setState('ready'); return }
    try {
      const [all, hid, tt] = await Promise.all([listSessions(), loadHidden(), loadTitles()])
      setTitles(tt)
      const n = Math.min(all.length, Math.max(count, SESSIONS_PER_LOAD))
      const parts = await Promise.all(all.slice(0, n).map(loadSession))
      if (!alive.current) return
      setSessions(all); setHidden(hid); setUpTo(n); setChats(parts.flat()); setState('ready')
    } catch (e) {
      if (alive.current) setState(s => (s === 'ready' ? s : e.code === 'private' ? 'private' : 'error'))
    }
  }, [])

  useEffect(() => {
    alive.current = true
    load(SESSIONS_PER_LOAD)
    return () => { alive.current = false }
  }, [load])
  useEffect(() => {                                              // pick up new chats (ours included) every 2 minutes
    const t = setInterval(() => { if (!document.hidden) load(upTo) }, REFRESH_MS)
    return () => clearInterval(t)
  }, [load, upTo])

  const refresh = useCallback(() => load(upTo), [load, upTo])
  const more = useCallback(() => load(upTo + SESSIONS_PER_LOAD), [load, upTo])

  const toggle = useCallback(async (ids, hide, key) => {
    setPending(key); setAdminErr('')
    try {
      if (MOCK) { setHidden(h => { const n = new Set(h); ids.forEach(i => (hide ? n.add(i) : n.delete(i))); return n }); return }
      const d = await adminCall({ action: hide ? 'hide' : 'unhide', ids }); setHidden(new Set(d.ids))
    }
    catch (e) { setAdminErr(e.message) }
    finally { setPending(null) }
  }, [])

  // Rename: in dev mode for everyone (titles.json), otherwise just in this browser. An empty name resets it.
  const rename = useCallback(async (key, title) => {
    title = (title || '').trim().slice(0, 80)
    if (!dev) {
      setMine(m => {
        const n = { ...m }; if (title) n[key] = title; else delete n[key]
        try { localStorage.setItem('my_titles', JSON.stringify(n)) } catch { /* storage off */ }
        return n
      })
      return
    }
    setPending(key); setAdminErr('')
    try {
      if (MOCK) { setTitles(t => { const n = { ...t }; if (title) n[key] = title; else delete n[key]; return n }); return }
      const d = await adminCall({ action: 'title', key, title }); setTitles(d.titles || {})
    } catch (e) { setAdminErr(e.message) }
    finally { setPending(null) }
  }, [dev])
  const titleOf = useCallback((key, fallback) => mine[key] || titles[key] || fallback, [mine, titles])

  const convs = useMemo(() => {
    const groups = new Map()
    for (const c of chats) {
      if (!c._id) c._id = chatId(c)
      const key = c.conversation_id ? `c:${c.conversation_id}` : `s:${c._id}`
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(c)
    }
    return [...groups.entries()]
      .map(([key, turns]) => {
        turns.sort((a, b) => (a.turn ?? 0) - (b.turn ?? 0) || (a.time || '').localeCompare(b.time || ''))
        const ids = turns.map(t => t._id)
        const hiddenAll = ids.every(id => hidden.has(id))
        return {
          key, ids, hidden: hiddenAll,
          title: mine[key] || titles[key] || (turns[0].message || '').trim() || '(empty)',
          latest: turns.reduce((m, t) => ((t.time || '') > m ? t.time : m), ''),
          variant: turns[turns.length - 1].ours_variant || null,
          turns: turns.filter(t => dev || !hidden.has(t._id)),
        }
      })
      .filter(g => g.turns.length && (dev || !g.hidden))
      .sort((a, b) => b.latest.localeCompare(a.latest))
  }, [chats, hidden, dev, mine, titles])

  return { convs, state, refresh, more, hasMore: upTo < sessions.length, toggle, pending, adminErr, rename, titleOf }
}

// A logged conversation as chat turns for the two columns (everything already finished).
export function toTurns(conv) {
  const side = s => ({ text: s?.text || '', tokens: s?.tokens || 0, done: true, hit_limit: !!s?.hit_limit, certainty: null, tok_per_s: null })
  return conv.turns.map(t => ({
    user: t.message || '', original: side(t.original), ours: side(t.ours),
    ...(t.by_size ? { bySize: Object.fromEntries(Object.entries(t.by_size).map(([k, v]) => [k, { original: side(v.original), ours: side(v.ours), ours_variant: v.ours_variant }])) } : {}),
  }))
}
