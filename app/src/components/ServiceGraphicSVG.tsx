import React from "react";

interface ServiceGraphicProps {
  kind: "allergens" | "no-camera" | "empty-scan" | "network-error";
  dark: boolean;
}

export function ServiceGraphicSVG({ kind, dark }: ServiceGraphicProps) {
  const stroke = dark ? "#EAE6DF" : "#21201F";
  const orange = dark ? "#FF6B2B" : "#E84C10";
  const cer = dark ? "#36322E" : "#FFFFFF";
  const rim = dark ? "#4A443F" : "#DFD9CF";
  const danger = dark ? "#FF453A" : "#D93025";
  const good = dark ? "#32D774" : "#188647";

  if (kind === "no-camera") {
    return (
      <svg viewBox="0 0 240 112" className="w-full h-[104px] block" aria-hidden="true">
        <rect x="64" y="24" width="112" height="68" rx="20" fill={cer} stroke={stroke} strokeWidth="2.2" />
        <path d="M92 24 L100 14 H140 L148 24" fill={cer} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="120" cy="58" r="20" fill={dark ? "#25221F" : "#F3EFE9"} stroke={stroke} strokeWidth="2.2" />
        <circle cx="120" cy="58" r="9" fill={orange} fillOpacity="0.22" stroke={orange} strokeWidth="2" />
        <line x1="86" y1="88" x2="154" y2="28" stroke={danger} strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="156" cy="39" r="3.5" fill={orange} />
      </svg>
    );
  }

  if (kind === "empty-scan") {
    return (
      <svg viewBox="0 0 240 112" className="w-full h-[104px] block" aria-hidden="true">
        <rect x="58" y="16" width="124" height="80" rx="18" fill={dark ? "#181615" : "#2B2826"} />
        <path d="M72 34 V26 H82 M168 34 V26 H158 M72 78 V86 H82 M168 78 V86 H158" fill="none" stroke={orange} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="76" y1="62" x2="164" y2="62" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="2" />
        <circle cx="120" cy="54" r="17" fill={orange} fillOpacity="0.22" stroke={orange} strokeWidth="2.2" />
        <text x="120" y="61" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800">?</text>
      </svg>
    );
  }

  if (kind === "network-error") {
    return (
      <svg viewBox="0 0 240 112" className="w-full h-[104px] block" aria-hidden="true">
        <path d="M78 72 H162 C174 72 182 64 182 54 C182 44 174 37 164 36 C160 22 146 14 130 14 C112 14 98 25 95 40 C83 41 74 49 74 60 C74 67 75 72 78 72 Z" fill={cer} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M106 54 Q120 44 134 54" fill="none" stroke={rim} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="154" cy="70" r="15" fill={orange} stroke={cer} strokeWidth="3" />
        <path d="M154 63 V71" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="154" cy="76" r="1.6" fill="#FFFFFF" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 96" className="w-full h-[84px] block" aria-hidden="true">
      <path d="M120 12 L156 24 V49 C156 71 139 83 120 88 C101 83 84 71 84 49 V24 L120 12 Z" fill={cer} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="120" cy="49" r="16" fill={good} fillOpacity="0.16" />
      <path d="M111 49 L117 55 L130 42" fill="none" stroke={good} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
