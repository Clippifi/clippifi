import { Plus } from "@/components/icons";
import { SUPPORT_EMAIL } from "@/lib/site";

// Plain answers about what people get. Rules, fees and limits live in the Terms, not here.
const QUESTIONS = [
  { q: "Do I need a lot of followers?", a: "No. You're paid for views, not followers. A small account can win with one good clip." },
  { q: "How do you know the views are real?", a: "You connect your account with the platform's own login, and we read the views from there. Fake views don't count." },
  { q: "When do I get paid?", a: "Once the brand approves your clip, what it earns becomes yours to withdraw." },
  { q: "What if a brand doesn't like my clip?", a: "They have to tell you why. If you think they're wrong, you can ask us to look." },
  { q: "Does it cost anything to join?", a: "No. Creators join free. Brands only pay for the campaigns they run." },
  { q: "Which apps work?", a: "TikTok now. Instagram and YouTube are next." },
];

export default function Questions() {
  return (
    <section id="faq" className="scroll-mt-20 py-section">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-x-16 gap-y-10 px-4 sm:px-6 lg:grid-cols-[5fr_7fr] lg:px-8">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <h2 className="text-title font-semibold text-foreground">Questions.</h2>
          <p className="mt-4 text-lede text-black/60">
            Something else?
            <br />
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-black transition-colors hover:text-black/60">
              {SUPPORT_EMAIL}
            </a>
          </p>
        </div>
        <div className="-mt-5 divide-y divide-black/8">
          {QUESTIONS.map(({ q, a }, i) => (
            <details
              key={q}
              name="faq"
              open={i === 0}
              className="group [interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-clip [&::details-content]:transition-[height,content-visibility] [&::details-content]:duration-300 [&::details-content]:transition-discrete [&[open]::details-content]:h-auto"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-inner py-5 text-xl font-semibold tracking-tight text-black focus-visible:outline-2 focus-visible:outline-ink sm:text-2xl [&::-webkit-details-marker]:hidden">
                {q}
                <Plus className="size-5 shrink-0 text-black/50 transition-transform duration-300 group-open:rotate-45" />
              </summary>
              <p className="max-w-[36rem] pr-10 pb-6 text-lede text-pretty text-black/65">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
