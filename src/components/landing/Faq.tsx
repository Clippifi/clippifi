import { ChevronDown } from "@/components/icons";
import { SUPPORT_EMAIL } from "@/lib/site";

// Plain answers about what people get. Rules, fees and limits live in the Terms, not here.
const faqs: { q: string; a: React.ReactNode }[] = [
  {
    q: "Do I need a lot of followers?",
    a: "No. You're paid for the views each clip gets, so a new account can earn as much as a big one when the clip does well.",
  },
  {
    q: "How do you know the views are real?",
    a: "You connect your account through the platform's official login, and we read each clip's views straight from it. Fake or bought views never get paid.",
  },
  {
    q: "How do I get paid?",
    a: "Your clip earns as it gets views. Once the brand approves it, the money is yours to withdraw to your bank.",
  },
  {
    q: "Is it free to join?",
    a: "Yes. Creators join and earn for free. Brands only pay for campaigns they choose to run.",
  },
  {
    q: "What does a brand control?",
    a: "Everything that matters: what creators make, what you pay for views, your budget, and which clips get approved.",
  },
  {
    q: "Which platforms can I use?",
    a: "TikTok today. Instagram and YouTube are coming next.",
  },
];

export default function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 bg-white py-20 dark:bg-[#0a0a0a]">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-semibold text-balance text-slate-900 sm:text-4xl dark:text-white">Questions</h2>
          <p className="mt-3 text-slate-500 dark:text-slate-400">Straight answers before you start.</p>
        </div>

        <div className="mt-10 divide-y divide-slate-200 border-y border-slate-200 dark:divide-white/10 dark:border-white/10">
          {faqs.map(({ q, a }) => (
            <details key={q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md font-medium text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500 dark:text-white [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{a}</p>
            </details>
          ))}
        </div>

        <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Something else? Email <span className="font-medium text-slate-900 select-all dark:text-white">{SUPPORT_EMAIL}</span>
        </p>
      </div>
    </section>
  );
}
