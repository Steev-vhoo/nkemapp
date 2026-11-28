"use client";

import { useState, useTransition } from "react";
import { markTalked } from "@/app/actions";
import { CheckIcon } from "@/components/icons";

export function TalkedButton({ friendId }: { friendId: string }) {
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending || done}
      onClick={() =>
        start(async () => {
          await markTalked(friendId);
          setDone(true);
        })
      }
      className="flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-bold disabled:opacity-70"
    >
      <CheckIcon size={15} />
      {done ? "Logged" : "We talked today"}
    </button>
  );
}
