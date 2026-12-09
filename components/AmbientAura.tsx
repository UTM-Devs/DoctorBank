"use client";

export default function AmbientAura() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
    >
      <div className="absolute -top-48 left-1/2 -translate-x-1/2 w-[56rem] h-[28rem] rounded-full bg-gradient-to-tr from-[#4285f4]/15 via-[#9b72cb]/12 to-[#d96570]/10 blur-3xl dark:from-[#4285f4]/20 dark:via-[#9b72cb]/15 dark:to-[#1ea7fd]/10" />
      <div className="absolute bottom-[-14rem] right-[-8rem] w-[36rem] h-[36rem] rounded-full bg-gradient-to-tl from-[#1a73e8]/10 via-[#7c5dfa]/10 to-transparent blur-3xl dark:from-[#8ab4f8]/10 dark:via-[#b89eff]/10" />
    </div>
  );
}
