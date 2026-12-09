import ThemeScript from "@/components/ThemeScript";
import HydrationGuard from "@/components/HydrationGuard";
import { LangProvider } from "@/components/Lang";
import SkipLink from "@/components/SkipLink";
import Nav from "@/components/Nav";
import CommandPalette from "@/components/CommandPalette";
import Hero from "@/components/Hero";
import Ticker from "@/components/Ticker";
import Work from "@/components/Work";
import AiSkills from "@/components/AiSkills";
import Workflow from "@/components/Workflow";
import Experience from "@/components/Experience";
import Capabilities from "@/components/Capabilities";
import Contact from "@/components/Contact";

export default function Home() {
  return (
    <LangProvider>
      <ThemeScript />
      <HydrationGuard />
      <SkipLink />

      <Nav />
      <CommandPalette />

      <main>
        <Hero />
        <Ticker />
        {/* Section order matches the nav numbering: 01 Work, 02 Experience,
            03 Capabilities, 04 AI Skills, 05 Workflow, 06 Contact. */}
        <Work />
        <Experience />
        <Capabilities />
        <AiSkills />
        <Workflow />
      </main>

      <Contact />

      <div className="grain" aria-hidden="true" />
    </LangProvider>
  );
}
