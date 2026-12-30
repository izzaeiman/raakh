"use client";

import { useEffect } from "react";
import { RaakhProvider, useRaakh } from "@/state/raakh";
import { ClosingMessage, SunsetTransition } from "@/components/ClosingMessage";
import { CreatorFooter } from "@/components/CreatorFooter";
import { EmberParticles } from "@/components/EmberParticles";
import { EmotionalPromptSelector } from "@/components/EmotionalPromptSelector";
import { LandingScene } from "@/components/LandingScene";
import { LetterWritingRoom } from "@/components/LetterWritingRoom";
import { Menu } from "@/components/Menu";
import { ReleaseRitualSelector } from "@/components/ReleaseRitualSelector";
import { RitualStage } from "@/components/RitualStage";
import { Rooms } from "@/components/Rooms";
import { SunsetScrollExperience } from "@/components/SunsetScrollExperience";
import { SunsetWorld } from "@/components/SunsetWorld";
import { MusicSection, VintageMusicPlayer } from "@/components/VintageMusicPlayer";

function Scenes() {
  const { room, ritual } = useRaakh();
  useEffect(() => {
    document.documentElement.style.overflow = room || ritual ? "hidden" : "";
  }, [room, ritual]);
  return (
    <>
      <a className="skip" href="#write">Go straight to the writing desk</a>
      <SunsetWorld />
      <SunsetScrollExperience>
        <div id="top" tabIndex={-1} />
        <LandingScene />
        <EmotionalPromptSelector />
        <LetterWritingRoom />
        <MusicSection />
        <ReleaseRitualSelector />
        <SunsetTransition />
        <ClosingMessage />
        <CreatorFooter />
      </SunsetScrollExperience>
      <Rooms />
      <VintageMusicPlayer />
      {ritual && <RitualStage key={ritual} ritual={ritual} />}
      <EmberParticles />
      <Menu />
      <div className="grain" aria-hidden="true" />
    </>
  );
}

export function Raakh() {
  return <RaakhProvider><Scenes /></RaakhProvider>;
}
