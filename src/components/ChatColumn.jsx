import { useEffect, useRef } from 'react'
import { Markdown, useSmoothText } from './Pane.jsx'
import LangTag from './LangTag.jsx'

const EMPTY = { text: '', tokens: 0, done: false, hit_limit: false, certainty: null, tok_per_s: null }
const TAG_I = '[Interpretation]:'
const TAG_R = '[Banglish reply]:'

// CWH+-I replies come as "[Interpretation]: <English>\n[Banglish reply]: <Banglish>". Split them so the chat shows a small
// "Understood as" line and then the reply. Works on partial (still streaming) text too.
export function splitReply(text) {
  const t = (text || '').replace(/^\s+/, '')
  if (!t) return { interp: null, reply: '' }
  if (TAG_I.startsWith(t)) return { interp: '', reply: '' }                       // the tag itself is still arriving
  if (!t.startsWith(TAG_I)) return { interp: null, reply: text }                  // a plain (-D style) reply
  const rest = t.slice(TAG_I.length)
  const k = rest.indexOf(TAG_R)
  if (k < 0) {                                                                    // reply tag not here yet: hide a half-arrived one
    let interp = rest
    for (let n = TAG_R.length - 1; n > 0; n--) if (interp.endsWith(TAG_R.slice(0, n))) { interp = interp.slice(0, -n); break }
    return { interp: interp.trim(), reply: '' }
  }
  return { interp: rest.slice(0, k).trim(), reply: rest.slice(k + TAG_R.length).replace(/^\s+/, '') }
}

function Assistant({ r, live, writing }) {
  const smooth = useSmoothText(live ? r.text || '' : '')
  const text = live ? smooth : r.text || ''
  const { interp, reply } = splitReply(text)
  const typing = live && (writing || smooth.length < (r.text || '').length)
  const nothing = !interp && !reply
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {interp != null && interp !== '' && (
        <div className="text-[13px] leading-snug text-faint">
          <span className="mr-1.5 font-medium text-muted">Understood as</span>{interp}
        </div>
      )}
      <div className="min-w-0 text-[15.5px] leading-[1.65]">
        {reply ? <><Markdown text={reply} />{typing && <span className="cursor" aria-hidden="true" />}</>
               : typing || (live && nothing) ? <span className="typing" aria-label="waiting for the reply"><i /><i /><i /></span>
               : nothing ? <span className="text-sm text-faint">(no reply)</span> : null}
      </div>
      {!typing && reply && (
        <div className="flex items-center gap-2">
          <LangTag text={reply} />
          {r.hit_limit && <span className="font-mono text-[11px] text-amber">length limit hit</span>}
        </div>
      )}
    </div>
  )
}

// One model's thread. Each column scrolls by itself and follows the newest text unless the reader scrolled up.
export default function ChatColumn({ side, title, subtitle, turns, streaming, stopped, accent, hidden }) {
  const last = turns.length ? turns[turns.length - 1][side] : EMPTY
  const writing = streaming && !last.done
  const status = writing ? 'writing…'
    : stopped && !last.done && last.text ? 'stopped'
    : last.done && last.tokens ? `${last.tokens} tok${last.tok_per_s ? ` · ${last.tok_per_s} tok/s` : ''}` : ''

  const box = useRef(null), pinned = useRef(true)
  const onScroll = () => { const el = box.current; if (el) pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60 }
  useEffect(() => { const el = box.current; if (el && pinned.current) el.scrollTop = el.scrollHeight })
  useEffect(() => { pinned.current = true }, [turns.length])

  return (
    <section aria-label={title} className={`${hidden ? 'hidden md:flex' : 'flex'} min-h-0 min-w-0 flex-col`}>
      <div className="hidden items-center justify-between gap-3 border-b border-line px-5 py-2.5 md:flex">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className={`text-[14px] font-semibold ${accent ? 'text-lime' : 'text-text'}`}>{title}</span>
          {subtitle && <span className="truncate font-mono text-[12px] text-faint">{subtitle}</span>}
        </div>
        <span className="shrink-0 font-mono text-[12px] text-faint">{status}</span>
      </div>
      <div ref={box} onScroll={onScroll} aria-live="polite" className="chat-scroll min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-7 px-5 py-6">
          {turns.map((t, i) => (
            <div key={i} className="flex flex-col gap-4">
              <div className="max-w-[85%] self-end rounded-[18px] bg-raise-2 px-4 py-2.5 text-[15px] leading-[1.55] whitespace-pre-wrap text-text">{t.user}</div>
              <Assistant r={t[side]} live={i === turns.length - 1} writing={i === turns.length - 1 && writing} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
