import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import ClipWall from "@/components/landing/money/ClipWall";
import HowItWorks from "@/components/landing/HowItWorks";
import CampaignTypes from "@/components/landing/CampaignTypes";
import Faq from "@/components/landing/Faq";
import CtaBanner from "@/components/landing/CtaBanner";
import Footer from "@/components/landing/Footer";
import Reveal from "@/components/landing/Reveal";
import { PRIVATE_BETA } from "@/server/access";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar onBand />
      <main className="flex-1">
        <Hero privateBeta={PRIVATE_BETA} />
        {/* The white sheet: slides up over the yellow hero as the page scrolls. */}
        <div className="relative z-10 -mt-10 rounded-t-card bg-white shadow-[0_-0.5rem_2rem_-1rem_rgb(0_0_0/0.25)] dark:bg-[#0a0a0a]">
        <ClipWall />
        <Reveal>
          <HowItWorks />
        </Reveal>
        <Reveal>
          <CampaignTypes />
        </Reveal>
        <Reveal>
          <Faq />
        </Reveal>
        <Reveal>
          <CtaBanner privateBeta={PRIVATE_BETA} />
        </Reveal>
        </div>
      </main>
      <Footer />
    </div>
  );
}
