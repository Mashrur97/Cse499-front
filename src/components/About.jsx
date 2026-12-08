import { STATS } from '../config.js'
import CountUp from './CountUp.jsx'
import Aurora from './Aurora.jsx'
import HeroTitle from './HeroTitle.jsx'

// The results and how-it-works sections from the old landing page, now on their own page (#about).
export default function About() {
  return (
    <>
    <section className="relative overflow-hidden border-b border-line">
      <Aurora />
      <div className="grid-bg pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto flex max-w-[1100px] flex-col gap-5 px-4 pt-16 pb-16 sm:px-8 sm:pt-20 sm:pb-20">
        <span className="font-mono text-[13px] text-faint">// nsu cse 499 · banglish fine-tuning, before and after</span>
        <HeroTitle />
        <p className="m-0 max-w-[600px] text-[17px] leading-[1.6] text-muted">
          Ask anything in Banglish. The original model and our fine-tuned version answer side by side, live, on two GPUs.
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          <a href="#" className="rounded-[9px] bg-lime px-5 py-3 text-[15px] font-semibold text-ink no-underline transition hover:bg-lime-2">Try it</a>
          <a href="#results" className="rounded-[9px] border border-line-2 px-5 py-3 font-mono text-[14px] text-muted no-underline transition hover:border-lime-deep hover:text-lime"
             onClick={e => { e.preventDefault(); document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' }) }}>results ↓</a>
        </div>
      </div>
    </section>
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-12 px-4 py-12 sm:px-8">
      <section id="results" className="flex scroll-mt-6 flex-col gap-5">
        <h2 className="m-0 font-display text-[26px] font-bold">Results</h2>
        <p className="m-0 max-w-[680px] text-[15px] leading-[1.6] text-muted">
          Our official model is Qwen3-4B with our Banglish adapter, evaluated on 186 knowledge questions asked in Banglish.
        </p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {STATS.map(s => (
            <div key={s.key} className="flex min-w-0 flex-col gap-1 rounded-[10px] border border-line bg-raise px-4 py-4">
              <span className="font-mono text-xs text-faint">{s.key}</span>
              <span className="font-display text-[22px] font-bold sm:text-[30px]"><CountUp parts={s.parts} /></span>
              <span className="text-xs text-muted">{s.note}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-5">
        <h2 className="m-0 font-display text-[26px] font-bold">How it works</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            ['01 data', '172k Banglish rows', 'Real Banglish chat, Wikipedia-grounded Q&A and premise-checking examples, written with Gemini as the teacher.'],
            ['02 train', 'QLoRA on 2 × T4', 'A small add-on (0.8% extra weights) on Qwen3-4B. Ten controlled variants; the winner picked by a rule fixed in advance.'],
            ['03 ship', 'Offline, 2.5 GB', '4-bit GGUF on Android: 3.4 tok/s on a Snapdragon 855+, 6-7 on an 870. No internet needed.'],
          ].map(([k, t, d]) => (
            <div key={k} className="flex flex-col gap-2 rounded-xl border border-line p-5">
              <span className="font-mono text-xs text-lime">{k}</span>
              <span className="font-display text-[22px] font-bold">{t}</span>
              <span className="text-[15px] leading-[1.55] text-muted">{d}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
    </>
  )
}
