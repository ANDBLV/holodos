import React from "react";

interface BrandLogoProps {
  variant?: "header" | "mini" | "playful" | "stacked";
}

/**
 * Approved DEC-008 brand logo: M05 (5 matte graphite 3D magnet tiles х о л о д + 2 orange glass O S).
 */
export function BrandLogo({ variant = "header" }: BrandLogoProps) {
  if (variant === "stacked") {
    const topRow = [
      { ch: "х", rot: -2.5 },
      { ch: "о", rot: 1.5 },
      { ch: "л", rot: -1.2 },
      { ch: "о", rot: 2.0 },
      { ch: "д", rot: -1.8 },
    ];
    return (
      <div className="inline-flex flex-col items-center gap-1.5 select-none" aria-label="холодOS">
        <div className="inline-flex items-center gap-1">
          {topRow.map((l, idx) => (
            <span
              key={idx}
              className="inline-flex items-center justify-center w-8 h-9 text-sm rounded-[9px] font-extrabold text-white mag-tile-dark"
              style={{ transform: `rotate(${l.rot}deg)` }}
            >
              {l.ch}
            </span>
          ))}
        </div>
        <div className="inline-flex items-center gap-1.5">
          <span
            className="inline-flex items-center justify-center w-11 h-12 text-xl rounded-[12px] font-extrabold text-white mag-tile-orange"
            style={{ transform: "rotate(2.2deg)" }}
          >
            O
          </span>
          <span
            className="inline-flex items-center justify-center w-11 h-12 text-xl rounded-[12px] font-extrabold text-white mag-tile-orange"
            style={{ transform: "rotate(-2.2deg)" }}
          >
            S
          </span>
        </div>
      </div>
    );
  }

  const playful = variant === "playful";
  const mini = variant === "mini";

  const letters = [
    { ch: "х", rot: playful ? -3.0 : 0, hi: false },
    { ch: "о", rot: playful ? 2.0 : 0, hi: false },
    { ch: "л", rot: playful ? -1.5 : 0, hi: false },
    { ch: "о", rot: playful ? 2.4 : 0, hi: false },
    { ch: "д", rot: playful ? -2.0 : 0, hi: false },
    { ch: "O", rot: playful ? 2.5 : 2.0, hi: true },
    { ch: "S", rot: playful ? -2.2 : -1.8, hi: true },
  ];

  const boxClass = mini
    ? "w-[18px] h-[20px] text-[10px] rounded-[5px]"
    : playful
      ? "w-[26px] h-[29px] text-[13px] rounded-[7px]"
      : "w-[22px] h-[25px] text-[12px] rounded-[6px]";

  const gapClass = mini ? "gap-[2px]" : playful ? "gap-[3px]" : "gap-[2.5px]";

  return (
    <span className={`inline-flex items-center ${gapClass} select-none`} aria-label="холодOS">
      {letters.map((l, idx) => (
        <span
          key={idx}
          className={`inline-flex items-center justify-center ${boxClass} font-extrabold text-white ${
            l.hi ? "mag-tile-orange" : "mag-tile-dark"
          }`}
          style={{ transform: `rotate(${l.rot}deg)` }}
        >
          {l.ch}
        </span>
      ))}
    </span>
  );
}
