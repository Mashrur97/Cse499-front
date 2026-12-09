import { useEffect, useMemo, useRef, useState } from 'react'
import Logo from './components/Logo.jsx'
import { useBackend, ago } from './useBackend.js'
import { BRAND, EXAMPLES, pickGreeting } from './config.js'
import ChatColumn from './components/ChatColumn.jsx'
import Composer from './components/Composer.jsx'
import PastChats from './components/PastChats.jsx'
import About from './components/About.jsx'
import NeuralLetters from './components/NeuralLetters.jsx'
import Sidebar, { SidebarIcon } from './components/Sidebar.jsx'
import { usePublicChats, toTurns } from './usePublicChats.js'

function load(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch { return d } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode */ } }

function useHashPage() {
  const get = () => ({ '#history': 'history', '#admin': 'admin', '#about': 'about' })[window.location.hash] || 'chat'
  const [page, setPage] = useState(get)
  useEffect(() => {
    const on = () => { setPage(get()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on)
  }, [])
  return page
}

function Status({ link }) {
  const on = link.state === 'online'
  const label = link.state === 'checking' ? 'Checking…' : on ? 'Online' : 'Offline'
  return (
    <span className="inline-flex items-center gap-2 text-[13px] text-muted" title={on ? 'The models are running' : 'The GPU session is off'}>
      <span className={`h-2 w-2 rounded-full ${on ? 'pulse-dot bg-lime' : 'bg-faint'}`} />{label}
    </span>
  )
}

const NavLink = ({ href, active, children }) => (
  <a href={href} className={`rounded-lg px-2 py-1.5 text-[13px] whitespace-nowrap no-underline sm:px-2.5 transition hover:bg-raise hover:text-text ${active ? 'text-text' : 'text-muted'}`}>{children}</a>
)

export default function App() {
  const page = useHashPage()
  const taps = useRef([])
  const [dev, setDev] = useState(() => load('dev', false))   // dev mode: hide / unhide chats from the sidebar
  const secretTap = () => {                              // 5 taps on Mashrur's card (About Us) within 4 s switches dev mode on / off
    const now = Date.now()
    taps.current = [...taps.current.filter(t => now - t < 4000), now]
    if (taps.current.length >= 5) { taps.current = []; setDev(d => { save('dev', !d); return !d }) }
  }
  useEffect(() => {                                      // backup: opening the site with #dev turns dev mode on
    const on = () => {
      if (window.location.hash !== '#dev') return
      setDev(true); save('dev', true)
      history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    on(); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on)
  }, [])
  const { link, names, size, setSize, allMode, sizes, viewSizes, models, warm, turns, phase, queuePos, error, busy, ask, stop, clearChat, loadConversation, convId, mode, setMode } = useBackend()
  const chats = usePublicChats(dev)
  const [sideOpen, setSideOpen] = useState(() => load('sidebar', true))   // desktop
  const [drawer, setDrawer] = useState(false)                              // phones
  useEffect(() => { setDrawer(false) }, [page])                            // close phone drawer on navigation (e.g. About Us)
  const [opened, setOpened] = useState(null)             // key of a one-shot chat opened from the list
  const toggleSide = () => setSideOpen(o => { save('sidebar', !o); return !o })
  const goChat = () => { if (window.location.hash) window.location.hash = '' }
  const newChat = () => { clearChat(); setOpened(null); setDrawer(false); goChat() }
  const openConv = c => {
    if (busy) return
    loadConversation(toTurns(c), c.key.startsWith('c:') ? c.key.slice(2) : null, c.variant)
    setOpened(c.key.startsWith('c:') ? null : c.key); setDrawer(false); goChat()
  }
  useEffect(() => {                                      // the backend uploads the log a few seconds after a reply
    if (phase !== 'done' && phase !== 'stopped') return
    const t = setTimeout(chats.refresh, 30_000); return () => clearTimeout(t)
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps
  const [baseSys, setBaseSys] = useState(false)
  const [tab, setTab] = useState('ours')                 // phones: which model is shown
  const offline = link.state !== 'online'
  const streaming = phase === 'streaming', stopped = phase === 'stopped'
  const send = text => { if (!busy && !offline) ask(text, baseSys) }
  const empty = !turns.length
  const greeting = useMemo(() => pickGreeting(), [convId]) // eslint-disable-line react-hooks/exhaustive-deps
  const activeKey = opened || `c:${convId}`
  const current = turns.length ? { key: `c:${convId}`, title: chats.titleOf(`c:${convId}`, turns[0].user), latest: new Date().toISOString(), turns: [] } : null
  const sidebar = (
    <Sidebar chats={chats} activeKey={activeKey} current={opened ? null : current} page={page} onOpen={openConv} onNew={newChat}
      onCollapse={() => (drawer ? setDrawer(false) : toggleSide())} onBrandTap={() => { if (!busy) newChat() }} onSecretTap={secretTap}
      onDevOff={() => { setDev(false); save('dev', false) }} dev={dev} busy={busy} />
  )

  // all-sizes mode: every turn holds each size's pair; show the chosen size's pair
  const view = turns.map(t => (t.bySize?.[size] ? { ...t, original: t.bySize[size].original, ours: t.bySize[size].ours } : t))
  const last = view[view.length - 1]
  const writingSide = s => streaming && last && !last[s].done
  const cols = [
    { side: 'original', title: 'Original', subtitle: names.original },
    { side: 'ours', title: 'Ours', subtitle: names.ours, accent: true },
  ]
  const note =
    phase === 'connecting' && !warm ? 'Connecting to the GPUs…' :
    phase === 'queued' ? `Someone else is chatting. You're number ${queuePos} in the queue.` : null

  return (
    <div className="flex h-dvh bg-ink">
      {sideOpen && <aside className="hidden shrink-0 border-r border-line md:block">{sidebar}</aside>}
      {drawer && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setDrawer(false)} aria-hidden="true" />
          <aside className="drawer-in absolute inset-y-0 left-0 shadow-[0_0_40px_rgba(0,0,0,.6)]">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-1">
          <button type="button" onClick={() => setDrawer(true)} aria-label="Open sidebar"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-muted transition hover:bg-raise hover:text-text md:hidden"><SidebarIcon /></button>
          {!sideOpen && (
            <button type="button" onClick={toggleSide} aria-label="Open sidebar" title="Open sidebar"
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-muted transition hover:bg-raise hover:text-text md:flex"><SidebarIcon /></button>
          )}
          <a href="#" onClick={e => { e.preventDefault(); if (!busy) newChat() }} className={`items-center gap-2 px-1 text-[16px] font-semibold text-text no-underline ${sideOpen ? 'flex md:hidden' : 'flex'}`}>
            <Logo size={28} />
            <span className="truncate max-[380px]:hidden">{BRAND}</span>
          </a>
        </div>
        <nav className="flex items-center gap-1 sm:gap-2">
          {page === 'chat' && !empty && (
            <button type="button" onClick={newChat} disabled={busy}
              aria-label="New chat" title="New chat"
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-line-2 bg-transparent px-2 py-1.5 text-[13px] whitespace-nowrap text-text sm:px-3 transition hover:bg-raise disabled:cursor-not-allowed disabled:opacity-40">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              <span className="hidden sm:inline">New chat</span>
            </button>
          )}
          {page !== 'chat' && <NavLink href="#">Chat</NavLink>}
          <NavLink href="#about" active={page === 'about'}>About Us</NavLink>
          <span className="ml-1 hidden sm:inline-flex"><Status link={link} /></span>
        </nav>
      </header>

      {page === 'history' || page === 'admin' ? (
        <div className="flex-1 overflow-y-auto"><PastChats key={page} admin={page === 'admin'} /></div>
      ) : page === 'about' ? (
        <div className="flex-1 overflow-y-auto"><About onSecretTap={secretTap} /></div>
      ) : (
        <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-ink">
          <NeuralLetters active={empty} />
          {empty ? (
            <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-8">
              <div className="m-auto flex w-full flex-col items-center gap-7">
              <div className="flex flex-col items-center gap-3 text-center">
                <h1 className="m-0 font-display text-[30px] font-bold sm:text-[38px]">{greeting}</h1>
                <p className="m-0 max-w-[520px] text-[15px] leading-[1.6] text-muted">
                  Ask anything in Banglish. The original model and our fine-tuned one answer side by side.
                </p>
              </div>
              {offline && link.state !== 'checking' && (
                <div className="max-w-[560px] rounded-2xl border border-line-2 bg-raise/90 px-5 py-4 text-center text-[14.5px] leading-relaxed text-muted backdrop-blur-xs" role="status">
                  The models are offline right now. They run on a free GPU session we start for demos
                  {link.updated ? <> (last online {ago(link.updated)})</> : null}. This page switches on by itself when it's running.
                </div>
              )}
              </div>
            </div>
          ) : (
            <>
              {viewSizes.length > 1 && (
                <div className="relative z-10 flex shrink-0 justify-center border-b border-line py-2">
                  <div role="radiogroup" aria-label="Model size" className="relative flex rounded-full border border-line-2 bg-raise p-0.5">
                    {[...viewSizes].sort((a, b) => parseFloat(a) - parseFloat(b)).map(sz => (
                      <button key={sz} type="button" role="radio" aria-checked={size === sz} onClick={() => setSize(sz)}
                        className={`cursor-pointer rounded-full border-0 px-4 py-1 text-[13px] font-semibold transition ${size === sz ? 'bg-lime text-ink' : 'bg-transparent text-muted hover:text-text'}`}>
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="relative z-10 flex shrink-0 border-b border-line md:hidden" role="tablist">
                {cols.map(c => (
                  <button key={c.side} type="button" role="tab" aria-selected={tab === c.side} onClick={() => setTab(c.side)}
                    className={`flex flex-1 cursor-pointer items-center justify-center gap-2 border-0 border-b-2 bg-transparent py-3 text-[14px] transition ${
                      tab === c.side ? (c.accent ? 'border-lime text-lime' : 'border-text text-text') : 'border-transparent text-faint'}`}>
                    {c.title}{c.subtitle && <span className="font-mono text-[11px] text-faint">{c.subtitle}</span>}
                    {writingSide(c.side) && <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-lime" aria-label="writing" />}
                  </button>
                ))}
              </div>
              <div className="relative z-10 grid min-h-0 flex-1 grid-cols-1 md:grid-cols-2 md:divide-x md:divide-line">
                {cols.map(c => (
                  <ChatColumn key={c.side} {...c} turns={view} streaming={streaming} stopped={stopped} hidden={tab !== c.side} />
                ))}
              </div>
            </>
          )}

          <div className="relative z-10 shrink-0 px-3 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-5">
            <div className="mx-auto flex w-full max-w-[860px] flex-col gap-2">
              {(note || error) && (
                <div className={`text-center text-[13px] ${error ? 'text-red' : 'text-muted'}`} role={error ? 'alert' : 'status'}>{error ? `Something went wrong: ${error}` : note}</div>
              )}
              <Composer onSend={send} onStop={stop} busy={busy} disabled={offline}
                placeholder={offline ? 'The models are offline' : empty ? 'Message both models in Banglish…' : 'Reply…'}
                mode={mode} setMode={setMode} baseSys={baseSys} setBaseSys={setBaseSys} examples={EXAMPLES} modelName={names.ours}
                sizes={sizes} size={size} setSize={setSize} models={models} />
              <p className="m-0 text-center text-[12px] leading-relaxed text-faint">
                Ours isn't perfect, but it understands Banglish. Chats are saved anonymously and shown publicly.
              </p>
            </div>
          </div>
        </main>
      )}
      </div>
    </div>
  )
}
