"use client";

import React, { useState } from "react";
import type { GeneratedRecipe } from "@integrations/schemas";
import { BrandLogo } from "../BrandLogo";
import { IconCamera, IconClock, IconFlame, IconStar } from "../Icons";

interface RecipesScreenProps {
  dark: boolean;
  recipes: GeneratedRecipe[];
  activeProductsCount: number;
  limit: 3 | 5;
  showCoverageIndicator: boolean;
  onGoStart: () => void;
  onGoHitl: () => void;
  onGoCamera: () => void;
  onOpenRecipe: (recipe: GeneratedRecipe, rank: number, tab: "ingredients" | "steps") => void;
}

export function RecipesScreen({
  dark,
  recipes,
  activeProductsCount,
  limit,
  showCoverageIndicator,
  onGoStart,
  onGoHitl,
  onGoCamera,
  onOpenRecipe,
}: RecipesScreenProps) {
  const [filter, setFilter] = useState<"all" | "home" | "fast" | "hearty">("all");

  const limited = recipes.slice(0, limit);
  const filtered = limited.filter((r) => {
    if (filter === "home") return r.missing_ingredients.length === 0;
    if (filter === "fast") return r.cooking_time_min <= 18;
    if (filter === "hearty") {
      return r.tags.some((t) => /сыт|ужин|горяч/i.test(t)) || r.kcal_per_portion >= 380;
    }
    return true;
  });

  const hero = filtered[0];
  const rest = filtered.slice(1);

  return (
    <div
      className="flex-1 flex flex-col relative overflow-hidden"
      style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}
    >
      {/* Frosted Sticky Header + Filters */}
      <div
        className={`px-4 pt-3 pb-2.5 space-y-2 z-10 ${
          dark ? "glass-header-dark" : "glass-header-light"
        }`}
      >
        <div className="flex items-center justify-between">
          <button type="button" onClick={onGoStart} className="cursor-pointer tap-scale">
            <BrandLogo variant="mini" />
          </button>
          <button
            type="button"
            onClick={onGoHitl}
            className="text-xs font-bold cursor-pointer"
            style={{ color: "var(--brand-primary)" }}
          >
            Список ({activeProductsCount})
          </button>
        </div>

        <h2 className="text-[22px] font-extrabold tracking-tight leading-tight">
          {limit === 3 ? "3 идеи на ужин" : "5 идей на ужин"}
        </h2>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: "all", label: `Все (${limited.length})` },
              { id: "home", label: "Всё дома" },
              { id: "fast", label: "До 18 мин" },
              { id: "hearty", label: "Сытно" },
            ] as const
          ).map((f) => {
            const act = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className="px-3 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer tap-scale"
                style={{
                  background: act ? "var(--brand-primary)" : "var(--bg-surface)",
                  color: act ? "var(--text-on-brand)" : "var(--text-primary)",
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Showcase */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-1.5 pb-28 space-y-3">
        {!hero ? (
          <div
            className="p-6 text-center rounded-[22px] space-y-2"
            style={{ background: "var(--bg-surface)" }}
          >
            <div className="text-sm font-bold">По этому фильтру блюд нет</div>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="text-xs font-bold cursor-pointer"
              style={{ color: "var(--brand-primary)" }}
            >
              Сбросить фильтр
            </button>
          </div>
        ) : (
          <>
            {/* HERO TOP-1 CARD */}
            <div
              className="rounded-[26px] overflow-hidden"
              style={{
                background: "var(--bg-surface)",
                boxShadow: dark
                  ? "0 10px 30px rgba(0,0,0,0.4)"
                  : "0 6px 24px rgba(33,32,31,0.06)",
              }}
            >
              <div className="p-2.5 pb-0">
                <div className="relative rounded-[18px] overflow-hidden h-[170px] bg-[#F1ECE6]">
                  <img
                    src={hero.image_url}
                    alt={hero.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                    {showCoverageIndicator ? (
                      <span
                        className="px-2.5 py-1 rounded-full text-xs font-bold tnum glass-pill-light"
                        style={{
                          color: hero.missing_ingredients.length ? "#C23908" : "#13733B",
                        }}
                      >
                        {hero.available_ingredients.length} из {hero.ingredients.length}
                        {hero.missing_ingredients.length === 0 ? " · Всё дома" : ""}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span className="px-2.5 py-1 rounded-full glass-pill-dark text-xs font-bold text-white inline-flex items-center gap-1 tnum">
                      <IconClock size={12} color="#FFFFFF" /> {hero.cooking_time_min} мин
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div
                      className="text-[11px] font-extrabold uppercase tracking-wide"
                      style={{ color: "var(--brand-primary)" }}
                    >
                      {showCoverageIndicator ? "Лучшее покрытие" : "Рецепт №1"}
                    </div>
                    <h3 className="text-base font-extrabold leading-snug">{hero.title}</h3>
                  </div>
                  <span
                    className="shrink-0 inline-flex items-center gap-0.5 text-xs font-extrabold tnum px-2 py-0.5 rounded-full"
                    style={{ background: "var(--brand-soft)", color: "var(--brand-on-soft)" }}
                  >
                    <IconStar size={12} color="var(--brand-primary)" />{" "}
                    {hero.rating_hint.toFixed(1)}
                  </span>
                </div>

                {showCoverageIndicator && hero.missing_ingredients.length > 0 && (
                  <div
                    className="text-xs px-3 py-1.5 rounded-xl font-medium"
                    style={{ background: "var(--brand-soft)", color: "var(--brand-on-soft)" }}
                  >
                    Не хватает:{" "}
                    {hero.missing_ingredients.map((m) => m.name).join(", ")}
                  </div>
                )}

                <div className="flex gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onOpenRecipe(hero, 1, "steps")}
                    className="flex-1 min-h-[44px] rounded-[16px] inline-flex items-center justify-center gap-1.5 text-sm font-extrabold cursor-pointer tap-scale glass-btn-orange"
                    style={{
                      background: "var(--brand-primary)",
                      color: "var(--text-on-brand)",
                    }}
                  >
                    <IconFlame size={15} color="var(--text-on-brand)" /> Готовлю это
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenRecipe(hero, 1, "ingredients")}
                    className="min-h-[44px] px-3.5 rounded-[16px] text-xs font-bold cursor-pointer tap-scale"
                    style={{ background: "var(--bg-subtle)", color: "var(--text-primary)" }}
                  >
                    Состав
                  </button>
                </div>
              </div>
            </div>

            {/* COMPACT REMAINING CARDS */}
            <div className="space-y-2.5">
              {rest.map((r, i) => {
                const rank = i + 2;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onOpenRecipe(r, rank, "ingredients")}
                    className="w-full p-2.5 rounded-[22px] text-left flex items-center gap-3 cursor-pointer tap-scale"
                    style={{
                      background: "var(--bg-surface)",
                      boxShadow: dark ? "none" : "0 2px 12px rgba(33,32,31,0.04)",
                    }}
                  >
                    <div className="w-[82px] h-[72px] rounded-[16px] overflow-hidden shrink-0 relative bg-[#F1ECE6]">
                      <img
                        src={r.image_url}
                        alt={r.title}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-full glass-pill-dark text-[10px] font-bold text-white tnum">
                        {r.cooking_time_min}м
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="text-sm font-bold leading-snug line-clamp-2">
                        {r.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] tnum">
                        {showCoverageIndicator ? (
                          <span
                            className="px-2 py-0.5 rounded-full font-bold"
                            style={{
                              background: r.missing_ingredients.length
                                ? "var(--brand-soft)"
                                : "var(--status-good-soft)",
                              color: r.missing_ingredients.length
                                ? "var(--brand-on-soft)"
                                : "var(--status-good)",
                            }}
                          >
                            {r.available_ingredients.length}/{r.ingredients.length}
                            {r.missing_ingredients.length
                              ? ` · докупить: ${r.missing_ingredients[0].name.toLowerCase()}`
                              : " · всё дома"}
                          </span>
                        ) : (
                          <span style={{ color: "var(--text-secondary)" }}>
                            {r.difficulty_label} · ★ {r.rating_hint.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Floating Liquid Glass Bottom Action Bar */}
      <div className="absolute bottom-0 inset-x-0 px-3.5 pb-4 pt-2 z-20 pointer-events-none">
        <div
          className={`p-2 rounded-[26px] pointer-events-auto ${
            dark ? "glass-dock-dark" : "glass-dock-light"
          }`}
        >
          <div className="flex items-center justify-between gap-2 px-0.5">
            <button
              type="button"
              onClick={onGoCamera}
              className="min-h-[44px] px-3.5 rounded-[18px] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer tap-scale"
              style={{ background: "var(--brand-soft)", color: "var(--brand-on-soft)" }}
            >
              <IconCamera size={15} /> Доснять полку
            </button>
            {hero && (
              <button
                type="button"
                onClick={() => onOpenRecipe(hero, 1, "steps")}
                className="flex-1 min-h-[44px] rounded-[18px] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-scale glass-btn-orange"
                style={{
                  background: "var(--brand-primary)",
                  color: "var(--text-on-brand)",
                }}
              >
                <IconFlame size={14} /> Готовить Топ-1
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
