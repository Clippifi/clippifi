import { Banknote, Clapperboard, Eye, type IconComponent, Link as LinkIcon, Megaphone, ShieldCheck, Upload, Wallet } from "@/components/icons";

type Step = { icon: IconComponent; title: string; text: string };

const creatorSteps: Step[] = [
  {
    icon: Clapperboard,
    title: "Find a campaign",
    text: "Browse brands looking for creators. No pitching, and no follower count needed.",
  },
  {
    icon: Upload,
    title: "Post your clip",
    text: "Make it your way, post it on your account, and send us the link.",
  },
  {
    icon: Eye,
    title: "Watch it earn",
    text: "Every real view adds to your earnings. Follow them live in your dashboard.",
  },
  {
    icon: Wallet,
    title: "Cash out",
    text: "Withdraw what you've earned straight to your bank.",
  },
];

const brandSteps: Step[] = [
  {
    icon: Megaphone,
    title: "Launch a campaign",
    text: "Tell creators what to make and what you'll pay for their views.",
  },
  {
    icon: ShieldCheck,
    title: "Pick the clips you like",
    text: "Clips come in from creators ready to post for you. You approve the ones that fit.",
  },
  {
    icon: LinkIcon,
    title: "See what's working",
    text: "Views, spend and your best clips and creators, all in one place.",
  },
  {
    icon: Banknote,
    title: "Pay for real views only",
    text: "Every view is checked before you pay for it. Unused budget is never lost.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-white py-20 dark:bg-[#0a0a0a]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold text-balance text-slate-900 sm:text-4xl dark:text-white">How Clippifi works</h2>
          <p className="mt-3 text-slate-500 dark:text-slate-400">
            Brands get reach they can see. Creators get paid for the attention they bring.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-8">
          <Track id="creators" label="For creators" steps={creatorSteps} />
          <Track id="brands" label="For brands" steps={brandSteps} />
        </div>
      </div>
    </section>
  );
}

function Track({ id, label, steps }: { id: string; label: string; steps: Step[] }) {
  return (
    <div id={id} className="scroll-mt-24 rounded-card border border-slate-100 bg-slate-50 p-6 sm:p-8 dark:border-white/10 dark:bg-[#111]">
      <h3 className="inline-flex rounded-full bg-brand-400 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-900">
        {label}
      </h3>
      <ol className="mt-6 flex flex-col gap-6">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="flex gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-inner bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white">
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-slate-900 dark:text-white">
                <span className="mr-1.5 text-slate-400 tabular-nums">{i + 1}.</span>
                {title}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
