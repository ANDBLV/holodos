"use client";

import React, { useRef } from "react";
import type { AllergenId, GeneratedRecipe } from "@integrations/schemas";
import { ALLERGEN_OPTIONS } from "@/lib/demo-data";
import { BrandLogo } from "../BrandLogo";
import { IconCamera, IconGallery, IconShield } from "../Icons";

interface StartScreenProps {
  dark: boolean;
  allergens: AllergenId[];
  limit: 3 | 5;
  isPremium: boolean;
  recentRecipes: GeneratedRecipe[];
  onOpenCamera: () => void;
  onUploadFromGallery: (files: File[]) => void;
  onOpenHitl: () => void;
  onOpenRecipes: () => void;
  onOpenRecipe: (recipe: GeneratedRecipe) => void;
  onOpenAllergens: () => void;
  onOpenProfile: () => void;
}

export function StartScreen({
  dark,
  allergens,
  limit,
  isPremium,
  recentRecipes,
  onOpenCamera,
  onUploadFromGallery,
  onOpenHitl,
  onOpenRecipes,
  onOpenRecipe,
  onOpenAllergens,
  onOpenProfile,
}: StartScreenProps) {
  const galleryRef = useRef<HTMLInputElement | null>(null);

  const allergenPillText = (() => {
    if (allergens.length === 0) return "Аллергены";
    if (allergens.length === 1) {
      const found = ALLERGEN_OPTIONS.find((a) => a.id === allergens[0]);
      if (!found) return "Фильтр (1)";
      return found.id === "meat" ? "Без мяса" : `Без: ${found.label.toLowerCase()}`;
    }
    return `Фильтр (${allergens.length})`;
  })();

  const steps = [
    { n: "1", t1: "Фото", t2: "холодильника", action: onOpenCamera },
    { n: "2", t1: "Список", t2: "ваших продуктов", action: onOpenHitl },
    {
      n: "3",
      t1: "Выбор",
      t2: limit === 3 ? "из 3 блюд" : "из 5 блюд",
      action: onOpenRecipes,
    },
  ];

  return (
    <div
      className="flex-1 flex flex-col relative overflow-hidden"
      style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}
    >
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length) onUploadFromGallery(files);
        }}
      />

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3 pb-28 space-y-4">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <BrandLogo variant="header" />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAllergens}
              className={`px-2.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 cursor-pointer tap-scale max-w-[128px] truncate ${
                dark ? "glass-dock-dark" : "glass-pill-light"
              }`}
              style={{ color: "var(--text-primary)" }}
            >
              <IconShield
                size={13}
                color={allergens.length ? "var(--status-good)" : "var(--text-secondary)"}
              />
              <span className="truncate">{allergenPillText}</span>
            </button>

            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Профиль и личный кабинет"
              title="Личный кабинет"
              className={`relative w-[34px] h-[34px] rounded-full inline-flex items-center justify-center text-xs font-extrabold cursor-pointer tap-scale shrink-0 ${
                dark ? "glass-dock-dark" : "glass-pill-light"
              }`}
            >
              <span
                className="w-[26px] h-[26px] rounded-full inline-flex items-center justify-center text-[11px] font-black text-white"
                style={{
                  background: "linear-gradient(145deg, #FF7D42 0%, #E84C10 100%)",
                  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
                }}
              >
                Я
              </span>
              {isPremium && (
                <span
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2"
                  style={{ background: "var(--status-good)", borderColor: "var(--bg-canvas)" }}
                />
              )}
            </button>
          </div>
        </div>

        {/* Hero Card + Warm Orange Tempered-Glass Fridge Shelves (DEC-010) */}
        <div
          className="p-4 rounded-[24px] space-y-3.5"
          style={{
            background: "var(--bg-surface)",
            boxShadow: dark
              ? "0 8px 24px rgba(0,0,0,0.35)"
              : "0 4px 18px rgba(33,32,31,0.05)",
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <h1
              className="text-[21px] font-extrabold leading-tight tracking-tight flex-1 min-w-0"
              style={{ color: "var(--text-primary)" }}
            >
              Сними холодильник — ужин готов за 3 минуты
            </h1>
            <img
              src="/brand/app-icon-120.png"
              alt="ХолодOS"
              className="w-12 h-12 object-cover ios-icon-sm shrink-0"
            />
          </div>

          <div
            className={`relative rounded-[18px] p-1.5 overflow-hidden ${
              dark ? "fridge-bay-dark" : "fridge-bay-light"
            }`}
          >
            <div
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-24 h-[2.5px] rounded-b-full"
              style={{
                background: dark
                  ? "linear-gradient(90deg, transparent, rgba(255,196,158,0.62), transparent)"
                  : "linear-gradient(90deg, transparent, rgba(255,255,255,0.98), transparent)",
                boxShadow: dark
                  ? "0 2px 10px rgba(255,130,72,0.42)"
                  : "0 2px 8px rgba(255,255,255,0.95)",
              }}
            />

            <div className="grid grid-cols-3 gap-1.5 relative z-[1] items-stretch">
              {steps.map((s) => (
                <button
                  key={s.n}
                  type="button"
                  onClick={s.action}
                  className={`text-left flex flex-col justify-start px-2 pt-2.5 pb-3 rounded-[14px] space-y-1 cursor-pointer tap-scale ${
                    dark ? "fridge-shelf-dark" : "fridge-shelf-light"
                  }`}
                >
                  <span
                    className="relative z-[1] w-5 h-5 rounded-full text-[11px] font-extrabold inline-flex items-center justify-center shrink-0"
                    style={{
                      background: dark
                        ? "rgba(255,107,43,0.28)"
                        : "rgba(255,238,226,0.95)",
                      color: "var(--brand-on-soft)",
                    }}
                  >
                    {s.n}
                  </span>
                  <div className="relative z-[1] text-xs font-extrabold leading-tight">
                    {s.t1}
                  </div>
                  <div
                    className="relative z-[1] text-[10.5px] leading-[1.25]"
                    style={{ color: dark ? "#CCB7AC" : "#66554C" }}
                  >
                    {s.t2}
                  </div>
                  <span
                    className={`pointer-events-none absolute left-1.5 right-1.5 bottom-[4.5px] h-[1px] rounded-full ${
                      dark ? "fridge-shelf-rim-dark" : "fridge-shelf-rim-light"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Recent / Starter Dinners Grid */}
        <div className="space-y-2.5">
          <div className="px-1 flex items-center justify-between">
            <span className="text-sm font-extrabold">Идеи на ужин</span>
            <button
              type="button"
              onClick={onOpenRecipes}
              className="text-xs font-bold cursor-pointer"
              style={{ color: "var(--brand-primary)" }}
            >
              Все рецепты
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {recentRecipes.slice(0, 4).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onOpenRecipe(r)}
                className="text-left overflow-hidden rounded-[20px] cursor-pointer tap-scale"
                style={{
                  background: "var(--bg-surface)",
                  boxShadow: dark ? "none" : "0 2px 10px rgba(0,0,0,0.04)",
                }}
              >
                <div className="relative h-[96px] bg-[#F1ECE6]">
                  <img
                    src={r.image_url}
                    alt={r.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-full glass-pill-dark text-[10px] font-bold text-white tnum">
                    {r.cooking_time_min} мин
                  </span>
                </div>
                <div className="p-2.5 space-y-0.5">
                  <div className="text-xs font-bold leading-snug line-clamp-2">
                    {r.title}
                  </div>
                  <div
                    className="text-[11px] font-semibold tnum"
                    style={{ color: "var(--brand-primary)" }}
                  >
                    ★ {r.rating_hint.toFixed(1)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Floating Liquid Glass Dock */}
      <div className="absolute bottom-0 inset-x-0 px-3.5 pb-4 pt-2 z-20 pointer-events-none">
        <div
          className={`p-2 rounded-[26px] pointer-events-auto ${
            dark ? "glass-dock-dark" : "glass-dock-light"
          }`}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCamera}
              className="flex-1 min-h-[50px] rounded-[20px] text-[15px] font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer tap-scale glass-btn-orange"
              style={{
                background: "var(--brand-primary)",
                color: "var(--text-on-brand)",
              }}
            >
              <IconCamera size={18} color="var(--text-on-brand)" /> Открыть камеру
            </button>
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              aria-label="Выбрать фото из галереи"
              title="Выбрать фото из галереи"
              className="w-[50px] h-[50px] rounded-[20px] flex items-center justify-center cursor-pointer tap-scale shrink-0"
              style={{
                background: "var(--brand-soft)",
                color: "var(--brand-on-soft)",
              }}
            >
              <IconGallery size={18} color="var(--brand-on-soft)" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
