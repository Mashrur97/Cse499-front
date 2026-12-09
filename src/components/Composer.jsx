import { useEffect, useRef, useState } from 'react'
import { MAX_CHARS } from '../config.js'

// The message box at the bottom: grows with the text, Enter sends, Shift+Enter is a new line.
// The ⋯ menu holds the two settings (conversation mode, giving the original our instruction).
export default function Composer({ onSend, onStop, busy, disabled, placeholder, mode, setMode, baseSys, setBaseSys, examples = [], modelName, sizes = [], size, setSize, models = {} }) {
  const [msg, setMsg] = useState('')
  const [menu, setMenu] = useState(false)
  const [ideas, setIdeas] = useState(false)              // the example-messages popover
  const ta = useRef(null), menuRef = useRef(null), ideasRef = useRef(null)

  useEffect(() => {                                   // auto-grow up to ~8 lines
    const el = ta.current; if (!el) return
    el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 200) + 'px'
  }, [msg])
  useEffect(() => {                                   // close the popovers on an outside click / Escape
    if (!menu && !ideas) return
    const off = e => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !menuRef.current?.contains(e.target)) setMenu(false)
      if (e.type === 'keydown' ? e.key === 'Escape' : !ideasRef.current?.contains(e.target)) setIdeas(false)
    }
    document.addEventListener('mousedown', off); document.addEventListener('keydown', off)
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', off) }
  }, [menu, ideas])

  const send = () => { const t = msg.trim(); if (!t || busy || disabled) return; setMsg(''); onSend(t) }
  const onKey = e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() } }

  return (
    <div className="relative rounded-[22px] border border-line-2 bg-raise shadow-[0_8px_30px_rgba(0,0,0,.35)] focus-within:border-faint">
      <label htmlFor="msg" className="sr-only">Your message (Banglish)</label>
      <textarea
        id="msg" ref={ta} rows={1} value={msg} maxLength={MAX_CHARS} disabled={disabled}
        onChange={e => setMsg(e.target.value)} onKeyDown={onKey} placeholder={placeholder}
        className="block max-h-[200px] w-full resize-none border-0 bg-transparent px-5 pt-4 pb-2 text-[16px] leading-[1.5] text-text outline-none placeholder:text-faint disabled:opacity-50"
      />
      <div className="flex items-center justify-between gap-2 px-3 pb-3">
        <div ref={menuRef} className="relative">
          <button type="button" aria-label="Model and settings" aria-expanded={menu} onClick={() => setMenu(m => !m)}
            className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full border-0 px-3 text-[13px] font-medium transition hover:bg-line hover:text-text ${menu ? 'bg-line text-text' : 'bg-transparent text-soft'}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-lime" aria-hidden="true" />
            {modelName || 'Ours'}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </button>
          {menu && (
            <div className="absolute bottom-11 left-0 z-20 w-[290px] rounded-2xl border border-line-2 bg-panel p-2 shadow-[0_12px_40px_rgba(0,0,0,.5)]">
              <div className="px-3 pt-2 pb-2 text-[12px] leading-snug text-faint">
                Ours: <span className="text-soft">{modelName || 'our fine-tuned model'}</span> · left side: the same model before our training
              </div>
              <div className="my-1 border-t border-line" />
              {sizes.length > 1 && (<>
                <div className="px-3 pt-2 pb-1 text-[12px] font-medium text-faint">Model size</div>
                {sizes.map(sz => (
                  <button key={sz} type="button" disabled={busy} onClick={() => { setSize(sz); setMenu(false) }}
                    className="flex w-full cursor-pointer items-start gap-3 rounded-xl border-0 bg-transparent px-3 py-2 text-left transition hover:bg-raise disabled:cursor-not-allowed disabled:opacity-50">
                    <span className={`mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 ${size === sz ? 'border-lime bg-lime' : 'border-line-2'}`} />
                    <span className="flex flex-col"><span className="text-[14px] text-text">{sz}{models[sz] ? <span className="ml-1.5 font-mono text-[12px] text-faint">{models[sz]}</span> : null}</span>
                      <span className="text-[12px] text-faint">{sz === '9B' ? 'Our best model' : sz === '4B' ? 'Small enough to run on a phone' : ''}</span></span>
                  </button>
                ))}
                <div className="my-1 border-t border-line" />
              </>)}
              <div className="px-3 pt-2 pb-1 text-[12px] font-medium text-faint">Conversation</div>
              {[['chat', 'Chat', 'Each model remembers its own earlier replies'], ['single', 'One-shot', 'Every message starts fresh']].map(([m, label, note]) => (
                <button key={m} type="button" disabled={busy} onClick={() => { if (mode !== m) setMode(m); setMenu(false) }}
                  className="flex w-full cursor-pointer items-start gap-3 rounded-xl border-0 bg-transparent px-3 py-2 text-left transition hover:bg-raise disabled:cursor-not-allowed disabled:opacity-50">
                  <span className={`mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 ${mode === m ? 'border-lime bg-lime' : 'border-line-2'}`} />
                  <span className="flex flex-col"><span className="text-[14px] text-text">{label}</span><span className="text-[12px] text-faint">{note}</span></span>
                </button>
              ))}
              <div className="my-1 border-t border-line" />
              <label className="flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2 transition hover:bg-raise">
                <input type="checkbox" checked={baseSys} onChange={e => setBaseSys(e.target.checked)} className="mt-1 h-3.5 w-3.5 accent-lime" />
                <span className="flex flex-col"><span className="text-[14px] text-text">Give the original our instruction</span>
                  <span className="text-[12px] text-faint">The same system prompt ours was trained with (how our evaluation compared them)</span></span>
              </label>
            </div>
          )}
        </div>
        {examples.length > 0 && (
          <div ref={ideasRef} className="mr-auto ml-1">
            <button type="button" aria-label="Example messages" aria-expanded={ideas} title="Example messages" onClick={() => setIdeas(o => !o)}
              className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full border-0 px-3 text-[13px] transition hover:bg-line hover:text-text ${ideas ? 'bg-line text-text' : 'bg-transparent text-muted'}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18h6M10 22h4" /><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z" /></svg>
              <span>Examples</span>
            </button>
            {ideas && (
              <div className="absolute bottom-[calc(100%+8px)] left-0 z-20 w-full max-w-[380px] rounded-2xl border border-line-2 bg-panel p-2 shadow-[0_12px_40px_rgba(0,0,0,.5)]">
                <div className="px-3 pt-2 pb-1 text-[12px] font-medium text-faint">Try one</div>
                {examples.map(ex => (
                  <button key={ex.id} type="button" disabled={busy || disabled} onClick={() => { setIdeas(false); onSend(ex.text) }}
                    className="block w-full cursor-pointer rounded-xl border-0 bg-transparent px-3 py-2 text-left text-[14px] leading-snug text-soft transition hover:bg-raise hover:text-text disabled:cursor-not-allowed disabled:opacity-50">
                    {ex.text}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {busy ? (
          <button type="button" aria-label="Stop" onClick={onStop}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-0 bg-text text-ink transition hover:bg-soft">
            <span className="h-3 w-3 rounded-[3px] bg-ink" />
          </button>
        ) : (
          <button type="button" aria-label="Send" onClick={send} disabled={disabled || !msg.trim()}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-0 bg-lime text-ink transition hover:bg-lime-2 disabled:cursor-not-allowed disabled:bg-line-2 disabled:text-faint">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
          </button>
        )}
      </div>
    </div>
  )
}
