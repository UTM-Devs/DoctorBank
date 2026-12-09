import React from "react";
import Image from "next/image";

export function GeminiSparkle({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="gemini-sparkle-grad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="50%" stopColor="#9B72CB" />
          <stop offset="100%" stopColor="#D96570" />
        </linearGradient>
      </defs>
      <path
        d="M12 2C12.3 7.2 16.8 11.7 22 12C16.8 12.3 12.3 16.8 12 22C11.7 16.8 7.2 12.3 2 12C7.2 11.7 11.7 7.2 12 2Z"
        fill="url(#gemini-sparkle-grad)"
      />
    </svg>
  );
}

export function DoctorBankLogo({ size = 34, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full overflow-hidden shadow-sm ring-1 ring-outline/80 shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <Image
        src="/doctor-bank-logo.png"
        alt="Doctor Bank AI logo"
        width={size}
        height={size}
        className="w-full h-full object-cover"
        priority
      />
    </span>
  );
}
