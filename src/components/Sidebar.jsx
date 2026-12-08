import { useEffect, useMemo, useRef, useState } from 'react'
import Logo from './Logo.jsx'
import { BRAND } from '../config.js'

const DAY = 86_400_000
function bucket(iso) {
  if (!iso) return 'Older'
  const t = new Date(iso), now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  if (t >= start) return 'Today'
  if (t >= start - DAY) return 'Yesterday'
  if (t >= start - 7 * DAY) return 'Previous 7 days'
  if (t >= start - 30 * DAY) return 'Previous 30 days'
  return 'Older'
}
const ORDER = ['Today', 'Yesterday', 'Previous 7 days', 'Previous 30 days', 'Older']

const Icon = ({ d, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)
export const SidebarIcon = () => <Icon d={<><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></>} />

// ChatGPT-style sidebar: new chat, search, the chat list grouped by day, links at the bottom.
// The list is the public chat log (everyone's chats); dev mode adds hide / unhide on each chat.
export default function Sidebar({ chats, activeKey, current, onOpen, onNew, onCollapse, onBrandTap, onSecretTap, onDevOff, dev, busy }) {
  const { convs, state, more, hasMore, toggle, pending, adminErr, rename } = chats
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)          // { key, draft } while renaming a chat
  const saveEdit = () => { if (editing) { rename(editing.key, editing.draft); setEditing(null) } }
  const [menuFor, setMenuFor] = useState(null)          // key of the chat whose ⋯ menu is open
  const menuRef = useRef(null)
  useEffect(() => {                                     // close the ⋯ menu on an outside tap / Escape
    if (!menuFor) return
    const off = e => { if (e.type === 'keydown' ? e.key === 'Escape' : !menuRef.current?.contains(e.target)) setMenuFor(null) }
    document.addEventListener('pointerdown', off); document.addEventListener('keydown', off)
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', off) }
  }, [menuFor])

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase()
    const items = convs.filter(c => !ql || c.turns.some(t => [t.message, t.original?.text, t.ours?.text].some(s => (s || '').toLowerCase().includes(ql))))
    if (current && !ql && !convs.some(c => c.key === current.key)) items.unshift(current)   // the chat you're in, before the log has it
    const g = new Map(ORDER.map(k => [k, []]))
    for (const c of items) g.get(bucket(c.latest)).push(c)
    return ORDER.map(k => [k, g.get(k)]).filter(([, v]) => v.length)
  }, [convs, current, q])

  return (
    <div className="flex h-full w-[272px] flex-col bg-panel">
      <div className="flex h-14 shrink-0 items-center justify-between px-3">
        <button type="button" onClick={onBrandTap} className="flex cursor-pointer items-center gap-2 border-0 bg-transparent p-1 text-[15px] font-semibold text-text">
          <Logo size={28} />
          {BRAND}
        </button>
        {dev && (
          <button type="button" onClick={onDevOff} title="Dev mode is on: click to switch it off"
            className="mr-auto ml-1 cursor-pointer rounded border border-[#5b4321] bg-transparent px-1.5 py-px font-mono text-[10px] text-amber hover:bg-[#2a1f10]">dev ×</button>
        )}
        <button type="button" onClick={onCollapse} aria-label="Close sidebar" title="Close sidebar"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-muted transition hover:bg-raise hover:text-text">
          <SidebarIcon />
        </button>
      </div>

      <div className="flex shrink-0 flex-col gap-1 px-2 pb-2">
        <button type="button" onClick={onNew} disabled={busy}
          className="flex cursor-pointer items-center gap-2.5 rounded-lg border-0 bg-transparent px-2.5 py-2 text-left text-[14px] text-text transition hover:bg-raise disabled:cursor-not-allowed disabled:opacity-50">
          <Icon d={<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></>} />New chat
        </button>
        <label className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-muted focus-within:bg-raise">
          <Icon d={<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>} />
          <span className="sr-only">Search chats</span>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search chats"
            className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[14px] text-text outline-none placeholder:text-muted" />
        </label>
      </div>

      <div className="flex shrink-0 items-center justify-between px-5 pt-1 pb-1">
        <span className="text-[12px] font-medium text-faint">Chats</span>
        <span className="rounded border border-line-2 px-1.5 py-px text-[10.5px] text-faint" title="Every chat on this demo is saved anonymously and listed here for everyone">Public</span>
      </div>

      <nav className="chat-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-3" aria-label="Chats">
        {state === 'loading' && <p className="px-3 py-2 text-[13px] text-faint">Loading…</p>}
        {state === 'private' && <p className="px-3 py-2 text-[13px] text-faint">The chat log isn't public yet.</p>}
        {state === 'error' && <p className="px-3 py-2 text-[13px] text-red">Couldn't load chats.</p>}
        {adminErr && <p className="px-3 py-2 text-[12px] text-red">{adminErr}</p>}
        {list.map(([label, items]) => (
          <div key={label} className="flex flex-col">
            <div className="px-3 pt-4 pb-1.5 text-[12px] font-medium text-faint">{label}</div>
            {items.map(c => (
              <div key={c.key} className={`group flex items-center rounded-lg transition ${c.key === activeKey ? 'bg-raise-2' : 'hover:bg-raise'} ${c.hidden ? 'opacity-50' : ''}`}>
                {editing?.key === c.key ? (
                  <input autoFocus value={editing.draft} maxLength={80} aria-label="Chat name"
                    onChange={e => setEditing({ key: c.key, draft: e.target.value })} onBlur={saveEdit}
                    onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditing(null) }}
                    className="m-1 min-w-0 flex-1 rounded-md border border-line-2 bg-ink px-2 py-1.5 text-[14px] text-text outline-none focus:border-lime-deep" />
                ) : (
                  <button type="button" onClick={() => onOpen(c)} onDoubleClick={() => setEditing({ key: c.key, draft: c.title })} disabled={busy} title={c.title}
                    className="min-w-0 flex-1 cursor-pointer truncate border-0 bg-transparent px-3 py-2 text-left text-[14px] text-soft disabled:cursor-not-allowed">
                    {c.hidden && <span className="mr-1.5 font-mono text-[10px] text-amber">hidden</span>}{c.title}
                  </button>
                )}
                {editing?.key !== c.key && (
                  <div ref={menuFor === c.key ? menuRef : null} className="relative shrink-0">
                    <button type="button" onClick={() => setMenuFor(k => (k === c.key ? null : c.key))} aria-label="Chat options" aria-expanded={menuFor === c.key}
                      className={`mr-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-faint transition hover:bg-line hover:text-text
                        ${menuFor === c.key ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-100'}`}>
                      {pending === c.key ? '…' : <Icon size={16} d={<><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>} />}
                    </button>
                    {menuFor === c.key && (
                      <div className="absolute top-9 right-1 z-30 w-[200px] rounded-xl border border-line-2 bg-panel p-1.5 shadow-[0_12px_40px_rgba(0,0,0,.5)]">
                        <button type="button" onClick={() => { setMenuFor(null); setEditing({ key: c.key, draft: c.title }) }}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border-0 bg-transparent px-3 py-2 text-left text-[14px] text-text hover:bg-raise">
                          <Icon size={15} d={<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></>} />
                          <span className="flex flex-col leading-tight">Rename<span className="text-[11px] text-faint">{dev ? 'for everyone' : 'only you see this'}</span></span>
                        </button>
                        {dev && c.ids && (
                          <button type="button" onClick={() => { setMenuFor(null); toggle(c.ids, !c.hidden, c.key) }}
                            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border-0 bg-transparent px-3 py-2 text-left text-[14px] text-amber hover:bg-raise">
                            {c.hidden
                              ? <Icon size={15} d={<><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>} />
                              : <Icon size={15} d={<><path d="M9.9 4.2A10 10 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-2.2 3.2M6.6 6.6A17 17 0 0 0 2 12s3.5 8 10 8a9.7 9.7 0 0 0 5.4-1.6" /><path d="m2 2 20 20" /></>} />}
                            {c.hidden ? 'Unhide' : 'Hide from everyone'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
        {state === 'ready' && hasMore && !q && (
          <button type="button" onClick={more} className="mx-3 mt-3 cursor-pointer border-0 bg-transparent p-0 text-[13px] text-muted hover:text-text">Show older chats</button>
        )}
      </nav>

      <div className="flex shrink-0 flex-col gap-0.5 border-t border-line p-2">
        <a href="#about" className="rounded-lg px-3 py-2 text-[13.5px] text-muted no-underline transition hover:bg-raise hover:text-text">About the project</a>
        {dev && <a href="#admin" className="rounded-lg px-3 py-2 text-[13.5px] text-amber no-underline transition hover:bg-raise">Admin page</a>}
        <div onClick={onSecretTap} className="flex cursor-default items-center gap-2.5 rounded-lg px-3 py-2 select-none">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-raise-2 text-[11px] font-semibold text-soft">499</span>
          <span className="flex min-w-0 flex-col leading-tight"><span className="truncate text-[13.5px] text-text">NSU CSE 499</span>
            <span className="truncate text-[11.5px] text-faint">Mashrur and team</span></span>
        </div>
      </div>
    </div>
  )
}
