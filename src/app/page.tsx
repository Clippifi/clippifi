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
        <div className="bg-white dark:bg-[#0a0a0a]">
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
