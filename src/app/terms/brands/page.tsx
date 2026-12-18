import type { Metadata } from "next";
import Link from "next/link";
import LegalLayout from "@/components/legal/LegalLayout";
import { LEGAL_UPDATED, SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Brand Terms of Service — Clippifi",
  description: "The terms for brands and agencies that fund and run campaigns on Clippifi.",
};

// Written from the founders' policy (private FOUNDATION.md). Numbers must match the app and the
// Creator Terms; change them together.
export default function BrandTermsPage() {
  return (
    <LegalLayout title="Brand Terms of Service" updated={LEGAL_UPDATED} current="brand">
      <p>
        These Brand Terms are an agreement between you, the business, person or agency running campaigns (“you”), and
        Clippifi (“Clippifi”, “we”, “us”). Clippifi is run by its founders from Nigeria and is not yet incorporated as a
        registered company. Creators follow the <Link href="/terms">Creator Terms</Link>. Our{" "}
        <Link href="/privacy">Privacy Policy</Link> and <Link href="/refund-policy">Refunds &amp; Payouts</Link> page are
        part of these terms.
      </p>
      <p>
        By creating, funding or running a campaign, you agree to these terms. If you act for a company or a client, you
        confirm you’re allowed to agree for them.
      </p>

      <h2>1. Words we use</h2>
      <p>
        Words such as campaign, clip, submission, minimum payout, round, hold and payment partner mean the same as in
        the <Link href="/terms">Creator Terms</Link>. <strong>Campaign budget</strong> is the amount you prepay for
        creators’ earnings on a campaign. <strong>Clippifi credit</strong> is budget left over from a campaign you
        ended, kept in US dollars on your account.
      </p>

      <h2>2. Who can run campaigns</h2>
      <p>
        <strong>2.1 Age and authority.</strong> You must be 18 or older and able to make a binding agreement.
      </p>
      <p>
        <strong>2.2 Business check.</strong> Before you fund your first campaign, we run a business check (KYB) on you.
      </p>
      <p>
        <strong>2.3 Where.</strong> In this first version, campaigns are priced in US dollars and paid by naira bank
        transfer from Nigeria.
      </p>

      <h2>3. What you’re paying for</h2>
      <p>
        <strong>3.1 A service, prepaid.</strong> You pay Clippifi in advance to deliver your campaign: we publish it to
        creators, verify their clips and views, and pay them for verified work. Your payment reaches Clippifi through our
        payment partner.
      </p>
      <p>
        <strong>3.2 Your budget is a record, not a deposit.</strong> We record your campaign budget and any Clippifi
        credit in our ledger and use them for creator earnings as work is delivered. They are not held in trust or in a
        separate account for you, and they don’t earn interest. Clippifi is not a bank, an escrow service or a payment
        processor.
      </p>
      <p>
        <strong>3.3 Minimum budget.</strong> A campaign needs a budget of at least $200, paid in full before it goes
        live.
      </p>

      <h2>4. Fees</h2>
      <p>
        <strong>4.1 Our fee</strong> is 10% of the budget, paid upfront with it. For example, a $1,000 budget costs
        $1,100. The whole budget goes to creators’ earnings. Our fee is kept in full and is never refunded, including on
        budget that goes unused. When you add budget or pay with Clippifi credit, the fee applies to the whole new
        budget.
      </p>
      <p>
        <strong>4.2 Creators pay their own fee.</strong> We also keep 10% of what each creator earns. It comes out of
        their side, not your budget.
      </p>
      <p>
        <strong>4.3 Paying.</strong> You pay by naira bank transfer; card payments aren’t available. Before you pay, we
        show the naira amount and how long that rate holds. Our payment partner adds its processing fee on top of the
        budget and our fee. We show it as an estimate before you pay, and it is never refunded.
      </p>

      <h2>5. Setting up a campaign</h2>
      <p>
        <strong>5.1 Your terms per platform:</strong> a rate per 1,000 views, a minimum payout (from $1 to $20, below
        the maximum) and a maximum payout per clip. You may also cap what one creator can earn and how many clips they
        can post. The maximum per clip and per creator can’t be more than the budget. In this first version, only TikTok
        clips can earn.
      </p>
      <p>
        <strong>5.2 Money terms lock at launch.</strong> Once a campaign is live, its rate, minimum payout, maximums and
        clip limit can’t change, because creators joined on them. You can still edit the brief, rules, tags, links,
        thumbnail and end date. The budget can only grow, through Add budget.
      </p>
      <p>
        <strong>5.3 Put every requirement in the brief.</strong> Content rules, disclosures and approval criteria must
        be written in the campaign on Clippifi. Requirements sent elsewhere (chats, email, documents) can’t be used to
        reject a clip.
      </p>
      <p>
        <strong>5.4 Your claims are your responsibility.</strong> Your brief, assets and advertising claims must be
        accurate and lawful, including any rules for regulated products, and you must have the rights to anything you
        ask creators to use.
      </p>
      <p>
        <strong>5.5 Industries we don’t serve:</strong> illegal drugs, weapons, adult sexual services, gambling where
        it is restricted, pyramid schemes, fraudulent financial products, hate speech and political disinformation. We
        may refuse or remove any campaign.
      </p>

      <h2>6. Reviewing clips</h2>
      <p>
        <strong>6.1 You decide every clip.</strong> Nothing is approved automatically, and Clippifi never approves a
        clip for you. A rejection needs a reason based on the campaign’s published brief.
      </p>
      <p>
        <strong>6.2 72 hours.</strong> Once a clip reaches its minimum payout, you have 72 hours to decide. After that
        it is marked overdue and comes first: clear overdue clips before newer ones. If what your overdue clips could
        pay is more than the budget left, the campaign stops taking new clips until you catch up.
      </p>
      <p>
        <strong>6.3 Escalation.</strong> If a clip is still waiting after 7 days, the creator can tell us. We check it
        against the brief and remind you, and the campaign takes no new clips until you decide.
      </p>
      <p>
        <strong>6.4 Earning starts before you review.</strong> Once a clip reaches its minimum payout, it earns from your
        budget, held until you decide. Rejecting a clip returns those earnings to your budget.
      </p>
      <p>
        <strong>6.5 Flags.</strong> You can ask us to check a clip. While we do, its approval and payout are on hold,
        but it keeps earning. If we clear it, everything it earned is paid.
      </p>
      <p>
        <strong>6.6 Blocking a creator</strong> rejects their waiting clips and takes back earnings on their approved
        clips that haven’t settled into their balance yet. That money returns to the campaign. Settled money is final.
        A block covers your campaigns only.
      </p>
      <p>
        <strong>6.7 Appeals.</strong> A creator can appeal any rejection, including one made by a block. If the reason
        isn’t based on the published brief, or you changed the rules after they posted, we can overturn the rejection
        and pay what the clip earned from the campaign’s budget. Winning an appeal doesn’t lift your block.
      </p>
      <p>
        <strong>6.8 Deleted or private clips.</strong> When a clip is deleted or made private, we stop counting its views
        (and start again if it becomes public). Views already counted still count. You still decide: approve or reject
        it if it’s waiting, or take back its earnings if it’s approved but not yet settled.
      </p>
      <p>
        <strong>6.9 After approval</strong> you can’t ask for changes. Until a round’s earnings settle into the
        creator’s balance, you can take them back only for fraud, a policy breach, a deleted or private post, or by
        blocking the creator. Settled earnings are final.
      </p>

      <h2>7. Budget, pausing and ending</h2>
      <p>
        <strong>7.1 Spending.</strong> Clips earn from your budget as verified views come in, at your rates and within
        your caps. When the budget runs out, clips stop earning new money. You can add budget at any time.
      </p>
      <p>
        <strong>7.2 Pausing</strong> stops new clips. Money owed for approved clips settles as normal. Views on existing
        clips during the pause still count, but their pay is held: it’s paid when you resume, or, if you end the
        campaign instead, it counts as owed and is paid before any refund is worked out.
      </p>
      <p>
        <strong>7.3 Ending for a refund.</strong> Asking for a refund ends the campaign, and it takes no new clips.
        First, you must approve or reject every clip that has reached its minimum payout. Clips that haven’t reached it
        yet have earned nothing and close automatically. Money already paid to creators, or owed for approved clips, is
        not refundable.
      </p>

      <h2>8. Using creators’ clips</h2>
      <p>
        <strong>8.1 Your licence.</strong> When you approve a clip, you may use it for the campaign’s stated purpose: as
        organic content on your own channels for 12 months. The creator keeps ownership.
      </p>
      <p>
        <strong>8.2 Paid ads</strong> need the creator’s explicit permission, either in your brief before they join, or
        in a separate agreement.
      </p>
      <p>
        <strong>8.3</strong> You can’t edit a clip without the creator’s permission. Using a clip beyond these limits is
        a breach of these terms, handled through our disputes process.
      </p>
      <p>
        <strong>8.4 Your materials.</strong> You allow creators in your campaign to use the footage, sounds, logos and
        other assets you provide, only to make and post clips for that campaign.
      </p>

      <h2>9. Views and fraud</h2>
      <p>
        We pay creators from the view counts we retrieve from their linked accounts for submitted posts, and we use
        automated checks and people to catch fake views. When we reverse a creator’s unsettled earnings for fraud or a
        policy breach, or you take them back under Section 6, that money goes back to your campaign budget.
      </p>

      <h2>10. Refunds and credit</h2>
      <p>
        <strong>10.1 What’s refundable:</strong> budget left once you end a campaign and every clip is decided,
        including budget freed by rejected clips.
      </p>
      <p>
        <strong>10.2 What isn’t:</strong> money paid or owed to creators, our 10% fee, and our payment partner’s
        processing fee.
      </p>
      <p>
        <strong>10.3 Clippifi credit.</strong> The refundable amount becomes Clippifi credit in US dollars, shown in
        Billing. You can use it to fund another campaign, or ask for it back to the same bank account you paid from,
        usually within 5 business days. It is never sent to another account or another brand. Any refund fee is shown
        before you confirm.
      </p>
      <p>
        Full details are on the <Link href="/refund-policy">Refunds &amp; Payouts</Link> page.
      </p>

      <h2>11. Chargebacks</h2>
      <p>
        If you dispute or reverse a payment with your bank, we may pause your campaigns and suspend your account while
        we investigate. Please contact us first at {SUPPORT_EMAIL}; most problems are faster to fix directly.
      </p>

      <h2>12. Confidentiality and leaderboards</h2>
      <p>
        We don’t share your budgets or results with other brands. Public campaign pages show your campaign, its rates,
        budget progress and top clips, with creators’ earnings shown only as bands.
      </p>

      <h2>13. Taxes</h2>
      <p>You are responsible for the taxes on what you buy through Clippifi. We don’t give tax advice.</p>

      <h2>14. Suspending or closing accounts</h2>
      <p>
        We may refuse, pause or remove a campaign, or suspend or close an account, that breaks these terms, for
        suspected fraud, or where the law requires it.
      </p>

      <h2>15. No guarantees</h2>
      <p>
        Clippifi is provided “as is”. We don’t promise any number of creators, clips or views, or that social platforms
        will keep giving us the data we rely on.
      </p>

      <h2>16. Limits on our liability</h2>
      <p>
        As far as the law allows, we aren’t liable for indirect or consequential losses, such as lost profits or lost
        data. Our total liability for any claim is limited to the fees you paid us in the three months before the claim.
        Nothing here limits rights the law doesn’t allow us to limit.
      </p>

      <h2>17. General</h2>
      <p>
        <strong>17.1 Changes.</strong> We may update these terms. We change the date at the top and tell you about
        important changes in the app or by email.
      </p>
      <p>
        <strong>17.2 Order.</strong> These Brand Terms, the Privacy Policy and the Refunds &amp; Payouts page are the
        whole agreement between us. If they conflict, these terms apply, except on privacy.
      </p>
      <p>
        <strong>17.3</strong> If a court finds one part unenforceable, the rest stands. Not enforcing a term doesn’t mean
        we give it up.
      </p>
      <p>
        <strong>17.4 Notices.</strong> We contact you in the app or at your account email. You can reach us at{" "}
        {SUPPORT_EMAIL}.
      </p>

      <h2>18. Governing law</h2>
      <p>
        These terms are governed by the laws of the Federal Republic of Nigeria, and disputes go to the courts of
        Nigeria.
      </p>
    </LegalLayout>
  );
}
