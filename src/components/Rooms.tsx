"use client";

import gsap from "gsap";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { progress, world } from "@/lib/world";
import { useRaakh, type Room } from "@/state/raakh";
import { MemoryDrawer } from "@/components/MemoryDrawer";
import { QuietRoom } from "@/components/QuietRoom";
import { ROOM_NAMES } from "@/components/Menu";
import { UnsaidDictionary } from "@/components/UnsaidDictionary";
import { YoungerSelf } from "@/components/YoungerSelf";

const SKY: Record<Room, number> = { "quiet-room": 0.52, "younger-self": 0.4, dictionary: 0.36, drawer: 0.42 };

function RoomFrame({ room, children }: { room: Room; children: ReactNode }) {
  const { enter } = useRaakh();
  const box = useRef<HTMLDivElement>(null);
  useFocusTrap(box, () => enter(null));
  return (
    <motion.div ref={box} role="dialog" aria-modal="true" aria-label={ROOM_NAMES[room]} className="room" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
      <button type="button" className="text-button room-leave" onClick={() => enter(null)} data-autofocus>Leave the room</button>
      <h2 className="line">{ROOM_NAMES[room]}</h2>
      {children}
    </motion.div>
  );
}

/** Side rooms open over the journey, under the same sky, and give the page back untouched. */
export function Rooms() {
  const { room } = useRaakh();
  useEffect(() => {
    world.hush = room ? 1 : 0;
    if (!room && world.hold === 0) return;
    gsap.killTweensOf(world, "hold,heldAt");
    if (!room) { gsap.to(world, { hold: 0, duration: 1.4, ease: "sine.inOut" }); return; }
    if (world.hold === 0) world.heldAt = progress();
    world.hold = 1;
    gsap.to(world, { heldAt: SKY[room], duration: 2.2, ease: "sine.inOut" });
  }, [room]);
  return (
    <AnimatePresence mode="wait">
      {room && (
        <RoomFrame key={room} room={room}>
          {room === "quiet-room" && <QuietRoom />}
          {room === "younger-self" && <YoungerSelf />}
          {room === "dictionary" && <UnsaidDictionary />}
          {room === "drawer" && <MemoryDrawer />}
        </RoomFrame>
      )}
    </AnimatePresence>
  );
}
