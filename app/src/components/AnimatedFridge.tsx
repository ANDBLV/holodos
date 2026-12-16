"use client";

import React, { useEffect, useMemo, useState } from "react";
import { resolveProductVisual } from "@integrations/product-catalog";
import type { AllergenId } from "@integrations/schemas";
import { IconBack } from "./Icons";

interface AnimatedFridgeProps {
  dark: boolean;
  mode: "recognizing" | "generating";
  limit: 3 | 5;
  allergens: AllergenId[];
  foundPreviewItems?: string[];
  onBack: () => void;
}

const ALLERGEN_SHORT: Record<AllergenId, string> = {
  nuts: "орехов",
  lactose: "молочки",
  gluten: "глютена",
  seafood: "рыбы",
  eggs: "яиц",
  meat: "мяса",
};

const DEFAULT_HINTS = ["Яйца", "Творог", "Сметана", "Сыр", "Черри", "Зелень"];

/**
 * Approved DEC-010 Loading Screen:
 * Zero engineering clutter (no KB/tokens/model IDs), sculptural breathing fridge with
 * 2-tier холод / OS magnets on the lower door (sole hero logo on this screen),
 * sliding pickle jar & 6 human kitchen statuses.
 */
export function AnimatedFridgeScreen({
  dark,
  mode,
  limit,
  allergens,
  foundPreviewItems,
  onBack,
}: AnimatedFridgeProps) {
  const [stageIdx, setStageIdx] = useState(mode === "generating" ? 4 : 0);

  const stages = useMemo(() => {
    const dishesWord = limit === 3 ? "3 простых ужина" : "5 простых ужинов";
    const activeAllergens = allergens.map((id) => ALLERGEN_SHORT[id]).filter(Boolean);
    const finalSub = activeAllergens.length
      ? `Следим, чтобы без ${activeAllergens.slice(0, 2).join(" и ")}`
      : "Оставляем только самые аппетитные и быстрые идеи";

    return [
      {
        title: "Заглядываем на верхнюю полку…",
        sub: "Смотрим, что притаилось за молоком и яйцами",
        shelfY: 36,
        jarShift: 0,
        jarRot: 0,
        foundCount: 1,
        progress: 18,
      },
      {
        title: "Отодвигаем банку с огурцами…",
        sub: "Ага, за ней прячутся творог и сметана",
        shelfY: 79,
        jarShift: 19,
        jarRot: 4,
        foundCount: 3,
        progress: 38,
      },
      {
        title: "Проверяем нижнюю полку и ящик…",
        sub: "Находим сыр, овощи и свежую зелень",
        shelfY: 120,
        jarShift: 5,
        jarRot: 0,
        foundCount: 5,
        progress: 58,
      },
      {
        title: "Заглядываем в карманы на дверце…",
        sub: "Масло и соусы тоже пригодятся для ужина",
        shelfY: 88,
        jarShift: 0,
        jarRot: 0,
        foundCount: 6,
        progress: 76,
      },
      {
        title: "Придумываем, что приготовить…",
        sub: `Собираем ${dishesWord} из того, что уже дома`,
        shelfY: 64,
        jarShift: 0,
        jarRot: 0,
        foundCount: 6,
        progress: 88,
      },
      {
        title: "Почти накрыли на стол…",
        sub: finalSub,
        shelfY: 52,
        jarShift: 0,
        jarRot: 0,
        foundCount: 6,
        progress: 96,
      },
    ];
  }, [limit, allergens]);

  useEffect(() => {
    const startIdx = mode === "generating" ? 4 : 0;
    setStageIdx(startIdx);
    const handle = setInterval(() => {
      setStageIdx((prev) => {
        if (mode === "generating") {
          return prev === 4 ? 5 : 4;
        }
        return (prev + 1) % stages.length;
      });
    }, 2400);
    return () => clearInterval(handle);
  }, [mode, stages.length]);

  const st = stages[stageIdx % stages.length];
  const bodyFillTop = dark ? "#302C29" : "#FFFFFF";
  const bodyFillBot = dark ? "#1F1C1A" : "#ECE7E0";
  const bodyStroke = dark ? "rgba(255,255,255,0.14)" : "#DFD7CD";
  const doorFillTop = dark ? "#383330" : "#FFFFFF";
  const doorFillBot = dark ? "#24201E" : "#F3EFEA";
  const chips = foundPreviewItems?.length ? foundPreviewItems.slice(0, 6) : DEFAULT_HINTS;

  return (
    <div className="flex-1 flex flex-col relative overflow-hidden" style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}>
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3 pb-10 space-y-3.5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="Вернуться назад"
            className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 cursor-pointer tap-scale ${
              dark ? "glass-dock-dark" : "glass-pill-light"
            }`}
            style={{ color: "var(--text-primary)" }}
          >
            <IconBack size={14} /> {mode === "generating" ? "Список" : "Камера"}
          </button>
          <span
            className="px-2.5 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5"
            style={{ background: "var(--brand-soft)", color: "var(--brand-on-soft)" }}
          >
            <span className="w-1.5 h-1.5 rounded-full loading-dot-pulse" style={{ background: "var(--brand-primary)" }} />
            {mode === "generating" ? "Подбираем блюда" : "Ищем ужин"}
          </span>
        </div>

        {/* Sculptural Animated Fridge */}
        <div
          onClick={() => setStageIdx((s) => (s + 1) % stages.length)}
          title="Нажми, чтобы сменить фразу"
          className={`relative rounded-[26px] px-3 pt-2.5 pb-2 overflow-hidden cursor-pointer flex items-center justify-center ${
            dark ? "fridge-bay-dark" : "fridge-bay-light"
          }`}
          style={{ minHeight: 234 }}
        >
          <svg viewBox="0 0 260 214" className="w-full max-w-[266px] h-[214px] block select-none" aria-label="ХолодOS заглядывает в холодильник">
            <defs>
              <radialGradient id="ld-halo" cx="52%" cy="44%" r="48%">
                <stop offset="0%" stopColor={dark ? "#FF6B2B" : "#FF8242"} stopOpacity={dark ? "0.42" : "0.32"} />
                <stop offset="58%" stopColor="#E84C10" stopOpacity={dark ? "0.14" : "0.10"} />
                <stop offset="100%" stopColor="#E84C10" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="ld-cavity" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFF5EA" />
                <stop offset="52%" stopColor="#FFC69B" />
                <stop offset="100%" stopColor="#F06A28" />
              </linearGradient>
              <linearGradient id="ld-body" x1="0" y1="0" x2="0.9" y2="1">
                <stop offset="0%" stopColor={bodyFillTop} />
                <stop offset="100%" stopColor={bodyFillBot} />
              </linearGradient>
              <linearGradient id="ld-door" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={doorFillTop} />
                <stop offset="100%" stopColor={doorFillBot} />
              </linearGradient>
              <linearGradient id="ld-beam" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.10" />
                <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.78" />
                <stop offset="100%" stopColor="#FF9B5E" stopOpacity="0.22" />
              </linearGradient>
              <linearGradient id="ld-jar-glass" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E5F7E3" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#87C48B" stopOpacity="0.72" />
              </linearGradient>
              <linearGradient id="ld-dark-mag" x1="0" y1="0" x2="0.8" y2="1">
                <stop offset="0%" stopColor="#35322F" />
                <stop offset="100%" stopColor="#1D1B19" />
              </linearGradient>
              <linearGradient id="ld-os-mag" x1="0" y1="0" x2="0.8" y2="1">
                <stop offset="0%" stopColor="#FF7A3E" />
                <stop offset="60%" stopColor="#E84C10" />
                <stop offset="100%" stopColor="#C93905" />
              </linearGradient>
              <filter id="ld-mag-sh" x="-20%" y="-20%" width="140%" height="150%">
                <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#140C08" floodOpacity="0.28" />
              </filter>
              <filter id="ld-os-sh" x="-25%" y="-20%" width="150%" height="160%">
                <feDropShadow dx="0" dy="1.8" stdDeviation="1.5" floodColor="#C93905" floodOpacity="0.42" />
              </filter>
              <clipPath id="ld-cavity-clip">
                <rect x="66" y="20" width="104" height="122" rx="11" />
              </clipPath>
            </defs>

            <ellipse cx="128" cy="201" rx="76" ry="8" fill={dark ? "rgba(0,0,0,0.54)" : "rgba(130,52,18,0.14)"} />
            <circle cx="136" cy="94" r="90" fill="url(#ld-halo)" className="fridge-halo" />

            <rect x="58" y="12" width="124" height="186" rx="22" fill="url(#ld-body)" stroke={bodyStroke} strokeWidth="1.5" />
            <rect x="66" y="20" width="104" height="122" rx="11" fill="url(#ld-cavity)" />
            <rect x="92" y="22" width="52" height="3.5" rx="1.75" fill="#FFFFFF" opacity="0.95" />

            <g clipPath="url(#ld-cavity-clip)">
              <g className="fridge-beam" style={{ transform: `translateY(${st.shelfY}px)` }}>
                <rect x="64" y="-10" width="108" height="32" rx="8" fill="url(#ld-beam)" opacity="0.65" />
                <rect x="68" y="4" width="100" height="2" rx="1" fill="#FFFFFF" opacity="0.92" />
              </g>

              {/* Shelf 1 */}
              <rect x="75" y="32" width="18" height="26" rx="4" fill="#FFFFFF" opacity="0.95" />
              <path d="M75 37 L84 30 L93 37 Z" fill="#F2E6DC" />
              <rect x="79" y="43" width="10" height="6" rx="2" fill="#E84C10" opacity="0.75" />
              <rect x="100" y="46" width="38" height="12" rx="5" fill="#D4B597" />
              <circle cx="109" cy="46" r="5" fill="#FFFBF5" />
              <circle cx="119" cy="46" r="5" fill="#FFFBF5" />
              <circle cx="129" cy="46" r="5" fill="#FFFBF5" />
              <rect x="68" y="58" width="100" height="4.5" rx="2" fill="#FFFFFF" opacity="0.82" />
              <rect x="68" y="60.5" width="100" height="2" rx="1" fill="#E84C10" opacity="0.28" />

              {/* Shelf 2 + Sliding Pickle Jar */}
              <rect x="82" y="77" width="28" height="22" rx="5" fill="#FFFFFF" opacity="0.96" />
              <rect x="82" y="77" width="28" height="6" rx="3" fill="#4A7BE0" />
              <rect x="142" y="79" width="19" height="20" rx="5" fill="#FFF8F0" opacity="0.95" />
              <rect x="141" y="77" width="21" height="4.5" rx="2" fill="#2A9B5B" />

              <g className="fridge-jar" style={{ transform: `translateX(${st.jarShift}px) rotate(${st.jarRot}deg)` }}>
                <rect x="96" y="72" width="22" height="27" rx="6" fill="url(#ld-jar-glass)" stroke="#FFFFFF" strokeWidth="1" />
                <rect x="100" y="79" width="4.5" height="14" rx="2.2" fill="#3B8746" transform="rotate(-8 102 86)" />
                <rect x="106" y="78" width="4.5" height="15" rx="2.2" fill="#2E7339" transform="rotate(6 108 86)" />
                <rect x="111" y="81" width="4" height="12" rx="2" fill="#4B9A56" transform="rotate(-4 113 87)" />
                <rect x="99" y="76" width="2.5" height="18" rx="1.2" fill="#FFFFFF" opacity="0.65" />
                <rect x="98" y="69" width="18" height="4.5" rx="2" fill="#E84C10" />
              </g>

              <rect x="68" y="99" width="100" height="4.5" rx="2" fill="#FFFFFF" opacity="0.82" />
              <rect x="68" y="101.5" width="100" height="2" rx="1" fill="#E84C10" opacity="0.28" />

              {/* Shelf 3 */}
              <path d="M77 136 L98 136 L94 121 Z" fill="#FFC94D" />
              <circle cx="88" cy="131" r="2" fill="#E39D1E" />
              <circle cx="92" cy="127" r="1.4" fill="#E39D1E" />
              <circle cx="114" cy="131" r="6" fill="#E83B28" />
              <circle cx="112" cy="129" r="1.8" fill="#FFFFFF" opacity="0.65" />
              <circle cx="124" cy="132" r="5.5" fill="#F04C37" />
              <circle cx="122" cy="130" r="1.5" fill="#FFFFFF" opacity="0.65" />
              <path d="M138 136 Q144 122 152 119 M141 136 Q148 126 156 126" stroke="#2D9C5A" strokeWidth="2.6" strokeLinecap="round" fill="none" />
              <rect x="70" y="123" width="96" height="17" rx="5" fill="#FFFFFF" opacity="0.28" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1" />
            </g>

            {/* Gently breathing upper door */}
            <g className="fridge-door-anim">
              <path d="M170 18 L198 10 Q206 8 206 17 L206 138 Q206 145 198 146 L170 142 Z" fill="url(#ld-door)" stroke={bodyStroke} strokeWidth="1.4" />
              <rect x="176" y="72" width="9" height="19" rx="3.5" fill="#E84C10" opacity="0.88" />
              <rect x="178.5" y="68" width="4" height="5" rx="1.5" fill="#21201F" />
              <rect x="174" y="90" width="16" height="3.5" rx="1.5" fill={dark ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.92)"} />
              <rect x="197" y="52" width="3.5" height="36" rx="1.75" fill={dark ? "#6E6862" : "#D2C9BF"} />
            </g>

            {/* Lower freezer door + 2-tier magnet logo */}
            <rect x="64" y="147" width="112" height="45" rx="13" fill="url(#ld-door)" stroke={bodyStroke} strokeWidth="1.2" />
            <line x1="74" y1="148.5" x2="166" y2="148.5" stroke="#FFFFFF" strokeOpacity={dark ? "0.18" : "0.88"} strokeWidth="1" strokeLinecap="round" />

            <g filter="url(#ld-mag-sh)">
              {[
                { ch: "х", x: 82, y: 153, r: -2.5 },
                { ch: "о", x: 97.5, y: 153.5, r: 1.8 },
                { ch: "л", x: 113, y: 152.8, r: -1.5 },
                { ch: "о", x: 128.5, y: 153.5, r: 2 },
                { ch: "д", x: 144, y: 153, r: -2 },
              ].map((m, i) => (
                <g key={i} transform={`translate(${m.x}, ${m.y}) rotate(${m.r} 6.5 6.5)`}>
                  <rect width="13" height="13" rx="3.6" fill="url(#ld-dark-mag)" />
                  <line x1="2.5" y1="1.2" x2="10.5" y2="1.2" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="0.9" strokeLinecap="round" />
                  <text x="6.5" y="9.4" textAnchor="middle" fontSize="8.6" fontWeight="800" fill="#FFFFFF">{m.ch}</text>
                </g>
              ))}
            </g>

            <g filter="url(#ld-os-sh)">
              <g transform="translate(102, 169.5) rotate(-3 8 8)">
                <rect width="16.5" height="16" rx="4.5" fill="url(#ld-os-mag)" />
                <line x1="3" y1="1.6" x2="13.5" y2="1.6" stroke="#FFE6D4" strokeOpacity="0.72" strokeWidth="1.1" strokeLinecap="round" />
                <text x="8.25" y="11.6" textAnchor="middle" fontSize="10.2" fontWeight="900" fill="#FFFFFF">O</text>
              </g>
              <g transform="translate(121.5, 170) rotate(2.6 8 8)">
                <rect width="16.5" height="16" rx="4.5" fill="url(#ld-os-mag)" />
                <line x1="3" y1="1.6" x2="13.5" y2="1.6" stroke="#FFE6D4" strokeOpacity="0.72" strokeWidth="1.1" strokeLinecap="round" />
                <text x="8.25" y="11.6" textAnchor="middle" fontSize="10.2" fontWeight="900" fill="#FFFFFF">S</text>
              </g>
            </g>

            <circle cx="214" cy="64" r="3.5" fill="#FF8C4C" className="fridge-mote-1" />
            <circle cx="222" cy="96" r="2.5" fill="#FFFFFF" className="fridge-mote-2" />
            <circle cx="44" cy="78" r="3" fill="#FF7B3B" className="fridge-mote-3" />
          </svg>
        </div>

        {/* Warm Orange Liquid Glass Live Story Card */}
        <div
          onClick={() => setStageIdx((s) => (s + 1) % stages.length)}
          className={`rounded-[22px] p-4 space-y-3 cursor-pointer ${dark ? "fridge-shelf-dark" : "fridge-shelf-light"}`}
        >
          <div key={stageIdx} className="relative z-[1] space-y-1 min-h-[46px] status-fade-up">
            <div className="text-[16px] font-extrabold leading-snug tracking-tight" style={{ color: "var(--text-primary)" }}>
              {st.title}
            </div>
            <div className="text-xs leading-snug" style={{ color: dark ? "#CCB7AC" : "#66554C" }}>
              {st.sub}
            </div>
          </div>

          <div className="relative z-[1] space-y-2.5">
            <div
              className="h-1.5 rounded-full overflow-hidden"
              style={{ background: dark ? "rgba(255,255,255,0.10)" : "rgba(232,76,16,0.12)" }}
            >
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${st.progress}%`,
                  background: "linear-gradient(90deg, #FF8A4C 0%, var(--brand-primary) 100%)",
                }}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {stages.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setStageIdx(i);
                    }}
                    aria-label={`Статус ${i + 1}`}
                    className="h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                    style={{
                      width: i === stageIdx % stages.length ? 20 : 6,
                      background:
                        i === stageIdx % stages.length
                          ? "var(--brand-primary)"
                          : i < stageIdx % stages.length
                            ? dark
                              ? "rgba(255,107,43,0.45)"
                              : "rgba(232,76,16,0.36)"
                            : dark
                              ? "rgba(255,255,255,0.16)"
                              : "rgba(140,64,28,0.18)",
                    }}
                  />
                ))}
              </div>
              <span className="text-[10.5px] font-semibold" style={{ color: dark ? "#B8A49A" : "#857065" }}>
                обычно до 30 сек
              </span>
            </div>
          </div>
          <span className={`pointer-events-none absolute left-3 right-3 bottom-[4.5px] h-[1px] rounded-full ${dark ? "fridge-shelf-rim-dark" : "fridge-shelf-rim-light"}`} />
        </div>

        {/* Softly appearing hints or confirmed items */}
        <div className="space-y-2 px-0.5">
          <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
            {mode === "generating" ? "Готовим из твоих продуктов" : "Что ищем на полках"}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {chips.map((item, i) => {
              const visible = mode === "generating" || i < st.foundCount;
              const vis = resolveProductVisual(item);
              return (
                <span
                  key={`${item}-${i}`}
                  className="pl-1 pr-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all duration-300"
                  style={{
                    opacity: visible ? 1 : 0.28,
                    transform: `scale(${visible ? 1 : 0.94})`,
                    background: visible
                      ? dark
                        ? "rgba(255,240,230,0.10)"
                        : "rgba(255,255,255,0.92)"
                      : "transparent",
                    color: visible ? "var(--text-primary)" : "var(--text-secondary)",
                    border: `1px solid ${
                      visible
                        ? dark
                          ? "rgba(255,168,120,0.22)"
                          : "rgba(232,76,16,0.14)"
                        : dark
                          ? "rgba(255,255,255,0.08)"
                          : "rgba(33,32,31,0.08)"
                    }`,
                  }}
                >
                  <img
                    src={vis.imageUrl}
                    alt=""
                    width={18}
                    height={18}
                    className="w-[18px] h-[18px] rounded-full object-cover bg-[#F1ECE6] shrink-0"
                  />
                  {item}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
