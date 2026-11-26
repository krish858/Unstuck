import Link from "next/link";
import { Wordmark, MarginNote, RedTick } from "@/components/notebook";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth";

const STEPS = [
  {
    t: "You ask.",
    d: "Pick the course and topic, then write where you got stuck. Before you post, you'll see if someone has already asked the same thing.",
  },
  {
    t: "A classmate picks it up.",
    d: "Students who are good at a course switch on helping for it. Your doubt shows up for them, longest-waiting first, and one of them claims it so two people don't write the same answer.",
  },
  {
    t: "They explain it.",
    d: "Explanations can have working, code and tables. When one makes it click, you mark it as the one that solved it.",
  },
  {
    t: "A teacher checks it.",
    d: "Faculty tick the good explanations, cross out the wrong ones, and merge questions that have been asked before.",
    red: true,
  },
  {
    t: "It goes in the library.",
    d: "Checked answers are saved and searchable, so next semester's batch finds them before they even have to ask.",
  },
];

export default async function Landing() {
  const session = await getSession();

  return (
    <div className="min-h-screen bg-paper">
      <header className="mx-auto flex h-16 max-w-[1100px] items-center justify-between px-5 md:px-8">
        <Wordmark />
        <nav className="flex items-center gap-5">
          {session ? (
            <Button asChild size="sm">
              <Link href="/home">Open Unstuck</Link>
            </Button>
          ) : (
            <>
              <Link href="/login" className="text-[15px] text-ink hover:underline underline-offset-4">Sign in</Link>
              <Button asChild size="sm">
                <Link href="/register">Create account</Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      {/* Hero: the headline next to the tutorial sheet it's about */}
      <section className="mx-auto grid max-w-[1100px] items-center gap-14 px-5 pt-14 pb-24 md:px-8 lg:grid-cols-[1fr_520px] lg:pt-24">
        <div>
          <h1 className="max-w-[12ch] text-[52px] leading-[0.98] font-black tracking-[-0.04em] text-ink sm:text-[76px]">
            Stuck at question three?
          </h1>
          <p className="mt-7 max-w-[46ch] text-[18px] leading-[1.6] text-[var(--ink-body)]">
            Ask your class, not the group chat. A classmate who&apos;s already done it explains, a teacher checks the
            answer, and it stays here for the next person who gets stuck on the same thing.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-5">
            <Button asChild size="lg">
              <Link href={session ? "/doubts/new" : "/register"}>Ask a doubt</Link>
            </Button>
            {!session && (
              <Link href="/login" className="text-[16px] text-ink underline decoration-[var(--rule-strong)] underline-offset-4 hover:decoration-ink">
                I already have an account
              </Link>
            )}
          </div>
        </div>

        <TutorialSheet />
      </section>

      {/* The flow, written down the margin of a page */}
      <section className="border-t-2 border-double border-[var(--rule-strong)] bg-sheet">
        <div className="margin-line mx-auto max-w-[1100px] px-5 pt-14 pb-16 md:px-8 md:[--margin-x:160px] max-md:before:hidden">
          <div className="grid gap-x-12 md:grid-cols-[104px_1fr]">
            <div />
            <h2 className="mb-10 text-[30px] font-extrabold tracking-[-0.02em] text-ink">What happens to your doubt</h2>
          </div>
          <ol>
            {STEPS.map((s, i) => (
              <li key={s.t} className="grid gap-x-12 border-b border-rule py-6 md:grid-cols-[104px_1fr]">
                <div className="md:text-right">
                  <span className={`hand text-[26px] leading-none ${s.red ? "text-redpen" : "text-ink"}`}>{i + 1}.</span>
                </div>
                <div className="max-w-[62ch]">
                  <h3 className={`text-[19px] font-bold ${s.red ? "text-redpen" : "text-ink"}`}>{s.t}</h3>
                  <p className="mt-1.5 text-[16px] leading-[1.65] text-[var(--ink-body)]">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-4 px-5 py-10 text-[14px] text-pencil md:px-8">
        <Wordmark />
        <span>Made for P23, peer doubt resolution.</span>
      </footer>
    </div>
  );
}

function TutorialSheet() {
  return (
    <figure className="relative" aria-label="A tutorial sheet with question three answered by a classmate">
      <div className="ruled margin-line rotate-[0.8deg] rounded-[3px] border border-rule px-6 pt-0.5 pb-6 shadow-[0_1px_0_#d6deeb,0_18px_40px_-20px_rgb(31_47_122/0.35)] [--margin-x:52px] [--rule-gap:34px]">
        <div className="pl-10 leading-[34px]">
          <div className="flex items-baseline justify-between">
            <span className="text-[15px] font-bold text-ink">Tutorial 4, Calculus II</span>
            <span className="hand text-[16px] text-pencil">Aarav, 1:47 am</span>
          </div>
          <div className="text-[15px] text-[var(--ink-body)]">
            1. ∫ sin²x dx <span className="hand ml-3 text-[18px] text-ink">done ✓</span>
          </div>
          <div className="text-[15px] text-[var(--ink-body)]">
            2. ∫ ln x dx <span className="hand ml-3 text-[18px] text-ink">done ✓</span>
          </div>
          <div className="text-[15px] font-semibold text-[var(--ink-body)]">
            3. ∫ x·eˣ dx
            <span className="hand ml-3 text-[19px] font-normal text-ink">tried u = eˣ, got worse?? stuck</span>
          </div>

          {/* The classmate's explanation, stuck onto the page */}
          <div className="relative mt-[17px] mb-[17px] -rotate-[1.2deg] rounded-[2px] border border-[#e9dfa8] bg-[#fff8cf] px-5 py-3 leading-[1.55] shadow-[0_8px_18px_-12px_rgb(80_60_0/0.45)]">
            <div className="text-[13px] font-semibold text-ink">Rohan, Calculus helper</div>
            <p className="mt-1 text-[14.5px] text-[var(--ink-body)]">
              Pick u with LIATE. x is algebraic, eˣ is exponential, so u = x and dv = eˣ dx.
            </p>
            <p className="mt-1 text-[14.5px] font-semibold text-ink">∫ x·eˣ dx = eˣ(x − 1) + C</p>
            <div className="absolute -right-4 -bottom-6 flex rotate-[-6deg] items-center gap-1">
              <RedTick double />
              <MarginNote tone="red" className="text-[19px]">very good — K.R.</MarginNote>
            </div>
          </div>

          <div className="text-[15px] text-[var(--ink-body)]">4. ∫ eˣ sin x dx</div>
          <div className="text-[15px] text-[var(--ink-body)]">5. ∫ x² cos x dx</div>
        </div>
      </div>
    </figure>
  );
}
