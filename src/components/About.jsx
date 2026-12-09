import { useState } from 'react'
import { STATS, TEAM_MEMBERS } from '../config.js'
import CountUp from './CountUp.jsx'
import Aurora from './Aurora.jsx'
import HeroTitle from './HeroTitle.jsx'

function MemberSlot({ member, onSecretTap }) {
  const [imgErr, setImgErr] = useState(false)
  const hasPhoto = Boolean(member.photo) && !imgErr

  return (
    <div onClick={member.secret ? onSecretTap : undefined} className="group flex select-none flex-col items-center gap-4 rounded-xl border border-line bg-raise/70 px-4 py-6 text-center transition duration-300 hover:border-lime-deep hover:bg-raise">
      {/* Circular picture frame */}
      <div className="h-28 w-28 rounded-full bg-gradient-to-b from-lime/50 via-line-2 to-line p-[2px] shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition duration-300 group-hover:from-lime/85 group-hover:via-lime-deep/80 lg:h-32 lg:w-32">
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-ink ring-1 ring-inset ring-white/5">
          {hasPhoto ? (
            <img
              src={member.photo}
              alt={member.name}
              onError={() => setImgErr(true)}
              className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-raise-2/90 to-ink text-faint transition duration-300 group-hover:text-muted">
              <svg
                width="40"
                height="40"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="8.5" r="4" />
                <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Name slot */}
      <div className="flex flex-col items-center gap-0.5">
        <h3 className="m-0 font-display text-[17px] leading-snug font-semibold tracking-tight text-text">{member.name}</h3>
        {member.role && <span className="font-mono text-[11.5px] whitespace-nowrap text-faint">{member.role}</span>}
      </div>
    </div>
  )
}

// About Us page (#about): hero, benchmark results, how it works, and Team Banglish.
export default function About({ onSecretTap }) {
  return (
    <>
    <section className="relative overflow-hidden border-b border-line">
      <Aurora />
      <div className="grid-bg pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto flex max-w-[1100px] flex-col gap-5 px-4 pt-16 pb-16 sm:px-8 sm:pt-20 sm:pb-20">
        <span className="font-mono text-[13px] text-faint">Unlocking Pretrained Knowledge Through Banglish</span>
        <HeroTitle />
        <p className="m-0 max-w-[600px] text-[17px] leading-[1.6] text-muted">
          Ask anything in Banglish. The original Qwen models and our fine-tuned versions (4B and 9B) answer side by side, live.
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          <a href="#" className="rounded-[9px] bg-lime px-5 py-3 text-[15px] font-semibold text-ink no-underline transition hover:bg-lime-2">Try it</a>
        </div>
      </div>
    </section>
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-12 px-4 py-12 sm:px-8">
      <section id="results" className="flex scroll-mt-6 flex-col gap-5">
        <h2 className="m-0 font-display text-[26px] font-bold">Results</h2>
        <p className="m-0 max-w-[680px] text-[15px] leading-[1.6] text-muted">
          Our official model is Qwen3-4B with our Banglish adapter, evaluated on 186 knowledge questions asked in Banglish.
        </p>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {STATS.map(s => (
            <div key={s.key} className="flex min-w-0 flex-col gap-1 rounded-[10px] border border-line bg-raise px-4 py-4">
              <span className="font-mono text-xs text-faint">{s.key}</span>
              <span className="font-display text-[17px] font-bold tracking-tight whitespace-nowrap sm:text-[22px] xl:text-[23px]"><CountUp parts={s.parts} /></span>
              <span className="text-xs text-muted">{s.note}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-1.5 rounded-[10px] border border-line border-l-2 border-l-lime/70 bg-raise px-4 py-4 sm:flex-row sm:items-baseline sm:gap-4">
          <span className="shrink-0 font-mono text-xs text-lime">and the 9B?</span>
          <span className="text-[14.5px] leading-[1.6] text-muted">
            The bigger Qwen3.5-9B already knows the facts, but it sometimes slips into English or mixed replies. Our adapter keeps it answering in Banglish. Full numbers coming soon.
          </span>
        </div>
      </section>
      <section className="flex flex-col gap-5">
        <h2 className="m-0 font-display text-[26px] font-bold">How it works</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            ['01 data', '172k Banglish rows', 'Real Banglish chat, Wikipedia-grounded Q&A and premise-checking examples, written with Gemini as the teacher.'],
            ['02 train', 'QLoRA on 2 × T4', 'A small add-on (0.8% extra weights) on Qwen3-4B, and the same recipe on Qwen3.5-9B. Ten controlled 4B variants; the winner picked by a rule fixed in advance.'],
            ['03 ship', 'Offline, 2.5 GB', 'The 4B as a 4-bit GGUF on Android: 3.4 tok/s on a Snapdragon 855+, 6-7 on an 870. No internet needed. The 9B runs on the demo GPUs.'],
          ].map(([k, t, d]) => (
            <div key={k} className="flex flex-col gap-2 rounded-xl border border-line p-5">
              <span className="font-mono text-xs text-lime">{k}</span>
              <span className="font-display text-[22px] font-bold">{t}</span>
              <span className="text-[15px] leading-[1.55] text-muted">{d}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="team" className="flex scroll-mt-6 flex-col gap-6 border-t border-line pt-12 pb-6">
        <h2 className="m-0 font-display text-[26px] font-bold sm:text-[30px]">Team Banglish</h2>

        <div className="relative overflow-hidden rounded-2xl border border-line bg-panel px-5 py-6 sm:px-8 sm:py-8">
          <div
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full opacity-20 blur-3xl"
            style={{ background: 'radial-gradient(circle, rgba(182,243,106,0.32), rgba(45,212,191,0.12) 55%, transparent 75%)' }}
            aria-hidden="true"
          />

          <div className="relative flex flex-col gap-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {TEAM_MEMBERS.map((member, index) => (
                <MemberSlot key={index} member={member} onSecretTap={onSecretTap} />
              ))}
            </div>

            <div className="flex flex-col justify-between gap-5 border-t border-line pt-7 md:flex-row md:items-end">
              <div className="flex max-w-[680px] flex-1 flex-col gap-2 border-l-2 border-lime/70 pl-5">
                <span className="font-mono text-[11.5px] tracking-wide text-faint uppercase">What we built</span>
                <p className="m-0 text-[15.5px] leading-[1.7] text-soft sm:text-[16.5px]">
                  We conversate with each other through social media in Banglish, but we text our favorite AI models in English or Bangla. Why is that? What if we could just ask them in Banglish as casually as I&apos;m asking you,{' '}
                  <span className="font-medium text-lime">cholen tahole ebar Chat e jai?</span>
                </p>
              </div>
              <a
                href="#"
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-[9px] border border-lime-deep bg-lime/10 px-4 py-2.5 text-[14px] font-semibold text-lime no-underline transition hover:border-lime hover:bg-lime hover:text-ink md:self-end"
              >
                <span>Open Chat</span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 5l7 7-7 7" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
    </>
  )
}
