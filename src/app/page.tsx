import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import ClipWall from "@/components/landing/money/ClipWall";
import TwoSides from "@/components/landing/sides/TwoSides";
import HowItWorksFilm from "@/components/landing/film/HowItWorksFilm";
import CampaignKinds from "@/components/landing/kinds/CampaignKinds";
import Questions from "@/components/landing/Questions";
import ClipCard from "@/components/landing/ending/ClipCard";
import Footer from "@/components/landing/Footer";
import { PRIVATE_BETA } from "@/server/access";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar onBand />
      <main className="flex-1 bg-white">
        <Hero privateBeta={PRIVATE_BETA} />
        <div className="relative overflow-x-clip">
        <ClipWall />
        <TwoSides />
        <HowItWorksFilm />
        <CampaignKinds />
        <Questions />
        <ClipCard privateBeta={PRIVATE_BETA} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
