import type { Metadata } from "next";
import Link from "next/link";
import LegalLayout from "@/components/legal/LegalLayout";
import { LEGAL_UPDATED, SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Refunds & Payouts — Clippifi",
  description: "How brands pay and get refunds, and how creators earn and withdraw on Clippifi.",
};

// Written from the founders' policy (private FOUNDATION.md §3, §7–§9). Numbers must match the app
// (src/lib/withdraw.ts) and the Creator and Brand Terms; change them together.
export default function RefundPolicyPage() {
  return (
    <LegalLayout title="Refunds & Payouts" updated={LEGAL_UPDATED} current="refunds">
      <p>
        How money moves on Clippifi: what brands pay, what comes back to them, how creators earn and how they get paid.
        This page is part of the <Link href="/terms">Creator Terms</Link> and the{" "}
        <Link href="/terms/brands">Brand Terms</Link>. All amounts on Clippifi are in US dollars.
      </p>

      <h2>For brands</h2>

      <h3>1. Paying for a campaign</h3>
      <p>
        <strong>1.1</strong> You prepay the whole campaign before it goes live: the budget, at least $200, plus our 10%
        fee. For example, a $1,000 budget costs $1,100. The whole budget goes to creators’ earnings.
      </p>
      <p>
        <strong>1.2</strong> You pay by naira bank transfer through our payment partner; card payments aren’t
        available. Before you pay, we show the naira amount and how long that rate holds. Our payment partner adds its
        processing fee on top, shown as an estimate before you pay.
      </p>

      <h3>2. Ending a campaign and refunds</h3>
      <p>
        <strong>2.1 Decide your clips first.</strong> Asking for a refund ends the campaign, and it takes no new clips.
        Before you can submit the request, you must approve or reject every clip that has reached its minimum payout.
        Clips that haven’t reached it yet have earned nothing and close automatically.
      </p>
      <p>
        <strong>2.2 Paused campaigns.</strong> Pay held for views during a pause counts as owed and is paid to creators
        before the refund is worked out.
      </p>
      <p>
        <strong>2.3 Refundable:</strong> budget left untouched, and budget freed by rejected clips.
      </p>
      <p>
        <strong>2.4 Not refundable:</strong> money paid or owed to creators for approved clips, our 10% fee (including
        on budget that goes unused), and our payment partner’s processing fee. Getting fewer views than hoped is not a
        reason for a refund.
      </p>
      <p>
        <strong>2.5 Clippifi credit.</strong> The refundable amount becomes Clippifi credit in US dollars, shown in
        Billing. Use it to fund another campaign (our 10% fee applies to the new budget), or ask for it back. In this
        first version you can’t add money to your credit directly.
      </p>
      <p>
        <strong>2.6 Refunds go back where they came from:</strong> the same bank account you paid from, usually within 5
        business days. Never to another account or another brand. Any refund fee is shown before you confirm.
      </p>

      <h3>3. Mistakes and fraud</h3>
      <p>
        If you were charged twice, charged for a campaign that was never created, or charged because of our error, tell
        us and we’ll refund the mistaken amount. When unsettled creator earnings on your campaign are taken back (for
        fake views, a block, or a deleted clip you decide not to pay for), that money goes back to your campaign budget.
      </p>

      <h3>4. Chargebacks</h3>
      <p>
        If you dispute a payment with your bank instead of contacting us, we may pause your campaigns and account while
        we look into it. Contact {SUPPORT_EMAIL} first.
      </p>

      <h2>For creators</h2>

      <h3>5. How you earn</h3>
      <p>
        <strong>5.1</strong> You earn the campaign’s rate for every 1,000 verified views, counted from submission for 30
        days, once your clip’s views are worth the campaign’s minimum payout. Rates shown are what you take home, after
        our 10% fee.
      </p>
      <p>
        <strong>5.2</strong> Submit each clip within 30 minutes of posting it. Earnings can be capped per clip, per
        creator and by the campaign’s budget.
      </p>

      <h3>6. When earnings become yours</h3>
      <p>
        <strong>6.1 Before approval</strong> a clip can earn, but that money is held. The brand approves or rejects
        every clip; nothing is approved automatically. Once your clip reaches the minimum payout, the brand has 72
        hours, then the clip is marked overdue. If it’s still waiting after 7 days, you can tell us and we push the
        brand to decide.
      </p>
      <p>
        <strong>6.2 After approval</strong> the clip earns in 7-day rounds. After each round there’s a 3-day hold for
        checks, then that round’s earnings move to your available balance. Settled earnings are final.
      </p>
      <p>
        <strong>6.3</strong> Keep the clip public and unchanged until its last round settles, about 33 days after
        submission. If you delete or hide it, the brand may reject it or take back what hasn’t settled. Materially
        editing it can stop earnings and reverse what hasn’t settled.
      </p>
      <p>
        <strong>6.4 Appeals.</strong> You can appeal any rejection, including one from a brand’s block, from the clip in
        the app. If we overturn it, we pay what the clip earned from the campaign’s budget.
      </p>

      <h3>7. Withdrawing</h3>
      <ul>
        <li>Minimum $5 per payout and $350 a day in total. You can withdraw more than once a day.</li>
        <li>
          Paid in naira to a Nigerian bank account in your own name. Payouts are sent as soon as you confirm and usually
          arrive within minutes.
        </li>
        <li>
          Your first withdrawal includes a one-time identity check, run by us through an identity verification
          service: your BVN, NIN, address and a quick selfie.
        </li>
        <li>
          Before you confirm, we show the exact naira amount, using our payment partner’s rate and fees. That is the
          amount sent. If a payout is delayed, it shows as processing; the amount doesn’t change.
        </li>
        <li>
          Your first bank account can receive money straight away. Switching to a different account needs an email
          code, and withdrawals to it start 48 hours later.
        </li>
        <li>You can’t change bank details while a payout is processing.</li>
        <li>If a payout fails, the money goes back to your available balance.</li>
      </ul>

      <h3>8. Reversals</h3>
      <p>
        We can reverse earnings for fraud, a policy breach, duplicate views, an altered post, an upheld dispute, a
        brand’s chargeback, or a payment made in error. A brand can also take back unsettled earnings under the{" "}
        <Link href="/terms">Creator Terms</Link> (Section 7). If a reversal is bigger than your balance, your balance
        can go below zero and your next earnings pay it off.
      </p>

      <h2>Everyone</h2>

      <h3>9. Taxes</h3>
      <p>
        You are responsible for taxes on what you earn or spend through Clippifi. We don’t withhold tax or give tax
        advice.
      </p>

      <h3>10. Changes and contact</h3>
      <p>
        We update this page as payment options change, and tell you about important changes in the app or by email.
        Questions about payments, refunds or payouts: {SUPPORT_EMAIL}.
      </p>
    </LegalLayout>
  );
}
