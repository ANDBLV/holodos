"use client";

import React, { useEffect, useState } from "react";
import { resolveProductVisual } from "@integrations/product-catalog";
import type { GeneratedRecipe } from "@integrations/schemas";
import { LOW_RATING_REASONS } from "@/lib/demo-data";
import { pluralRu } from "@/lib/format-ru";
import {
  IconBack,
  IconBag,
  IconCheck,
  IconClock,
  IconFlame,
  IconHeart,
  IconPause,
  IconPlay,
  IconStar,
} from "../Icons";
import { StepVisualCard } from "../StepVisualSVG";

interface RecipeDetailScreenProps {
  dark: boolean;
  recipe: GeneratedRecipe;
  initialTab: "ingredients" | "steps";
  portions: number;
  isFavorite: boolean;
  shoppingItems: Array<{ key: string; name: string }>;
  onSetPortions: (p: number) => void;
  onToggleFavorite: (recipe: GeneratedRecipe) => void;
  onToggleShopItem: (key: string, name: string) => void;
  onBack: () => void;
  onCookStarted: () => void;
  onRate: (rating: number, lowReason?: string) => void;
}

function fmtAmount(n: number): string {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(".", ",");
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function RecipeDetailScreen({
  dark,
  recipe,
  initialTab,
  portions,
  isFavorite,
  shoppingItems,
  onSetPortions,
  onToggleFavorite,
  onToggleShopItem,
  onBack,
  onCookStarted,
  onRate,
}: RecipeDetailScreenProps) {
  const [tab, setTab] = useState<"ingredients" | "steps">(initialTab);
  const [focusMode, setFocusMode] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [rating, setRating] = useState(0);
  const [lowReason, setLowReason] = useState("");
  const [cookTracked, setCookTracked] = useState(initialTab === "steps");

  const curStepIdx = Math.min(activeStep, Math.max(0, recipe.steps.length - 1));
  const curStep = recipe.steps[curStepIdx] ?? recipe.steps[0];

  const [timerSec, setTimerSec] = useState(curStep?.visual.timer_sec ?? 0);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    setTimerRunning(false);
    setTimerSec(curStep?.visual.timer_sec ?? 0);
  }, [curStepIdx, recipe.id, curStep?.visual.timer_sec]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  function handleStartCooking() {
    if (!cookTracked) {
      setCookTracked(true);
      onCookStarted();
    }
    setTab("steps");
  }

  function handleToggleStep(idx: number, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    setTimerRunning(false);
    if (doneSteps.includes(idx)) {
      setDoneSteps((prev) => prev.filter((i) => i !== idx));
    } else {
      setDoneSteps((prev) => [...prev, idx]);
      if (idx + 1 < recipe.steps.length) {
        setActiveStep(idx + 1);
      }
    }
  }

  function handleRating(n: number) {
    setRating(n);
    if (n >= 4) {
      setLowReason("");
      onRate(n);
    } else {
      onRate(n, lowReason || undefined);
    }
  }

  function handleLowReason(reason: string) {
    setLowReason(reason);
    onRate(rating || 3, reason);
  }

  const allDone = doneSteps.length >= recipe.steps.length;

  // 6B. 1-TAP FOCUS MODE (DEC-009)
  if (tab === "steps" && focusMode && curStep) {
    const isDone = doneSteps.includes(curStepIdx);
    return (
      <div
        className="flex-1 flex flex-col relative overflow-hidden"
        style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}
      >
        <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setFocusMode(false)}
            className="px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer tap-scale"
            style={{ background: "var(--bg-surface)", color: "var(--text-primary)" }}
          >
            <IconBack size={14} /> К ленте
          </button>
          <span
            className="f-mono text-xs font-extrabold px-2.5 py-1 rounded-full"
            style={{ background: "var(--brand-soft)", color: "var(--brand-on-soft)" }}
          >
            Шаг {curStepIdx + 1} из {recipe.steps.length}
          </span>
        </div>

        {/* Interactive Progress Segments */}
        <div className="px-4 pb-3 flex gap-1.5">
          {recipe.steps.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActiveStep(i)}
              aria-label={`Шаг ${i + 1}`}
              className="h-1.5 flex-1 rounded-full cursor-pointer transition"
              style={{
                background: doneSteps.includes(i)
                  ? "var(--status-good)"
                  : i === curStepIdx
                    ? "var(--brand-primary)"
                    : "var(--bg-subtle)",
              }}
            />
          ))}
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-28 space-y-3.5">
          <div
            className="p-4 rounded-[26px] space-y-4"
            style={{
              background: "var(--bg-surface)",
              boxShadow: dark
                ? "0 8px 24px rgba(0,0,0,0.35)"
                : "0 6px 22px rgba(33,32,31,0.06)",
            }}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-xs font-extrabold uppercase tracking-wide"
                  style={{ color: "var(--brand-primary)" }}
                >
                  {curStep.visual.heat_label}
                </span>
                <span
                  className="text-xs font-semibold truncate max-w-[170px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {recipe.title}
                </span>
              </div>
              <h2 className="text-[21px] font-extrabold leading-tight">{curStep.title}</h2>
              <p className="text-[15px] leading-relaxed">{curStep.instruction}</p>
            </div>

            <StepVisualCard
              visual={curStep.visual}
              dark={dark}
              large
              recipeIngredients={recipe.ingredients}
            />

            {curStep.visual.timer_sec > 0 && (
              <div
                className="p-3 rounded-2xl flex items-center justify-between"
                style={{ background: "var(--brand-soft)" }}
              >
                <div>
                  <div
                    className="text-[10px] font-bold uppercase"
                    style={{ color: "var(--brand-on-soft)" }}
                  >
                    Таймер этого шага
                  </div>
                  <div
                    className="text-xl font-extrabold f-mono"
                    style={{ color: "var(--brand-on-soft)" }}
                  >
                    {fmtTime(timerSec)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (timerSec === 0) setTimerSec(curStep.visual.timer_sec);
                    setTimerRunning((r) => !r);
                  }}
                  className="min-h-[38px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer tap-scale"
                  style={{
                    background: "var(--brand-primary)",
                    color: "var(--text-on-brand)",
                  }}
                >
                  {timerRunning ? (
                    <>
                      <IconPause size={12} color="var(--text-on-brand)" /> Пауза
                    </>
                  ) : (
                    <>
                      <IconPlay size={12} color="var(--text-on-brand)" /> Старт
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {allDone && (
            <div
              className="p-4 rounded-[22px] space-y-2.5"
              style={{ background: "var(--bg-surface)" }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">Ужин готов! Как получилось?</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`Оценка ${n} из 5`}
                      onClick={() => handleRating(n)}
                      className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer tap-scale"
                      style={{
                        background:
                          rating >= n ? "var(--brand-soft)" : "var(--bg-subtle)",
                      }}
                    >
                      <IconStar
                        size={15}
                        color={rating >= n ? "var(--brand-primary)" : "var(--text-secondary)"}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="absolute bottom-0 inset-x-0 px-3.5 pb-4 pt-2 z-20 pointer-events-none">
          <div
            className={`p-2 rounded-[26px] pointer-events-auto ${
              dark ? "glass-dock-dark" : "glass-dock-light"
            }`}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={curStepIdx === 0}
                onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                className="min-h-[46px] px-3.5 rounded-[18px] text-xs font-bold cursor-pointer tap-scale disabled:opacity-40"
                style={{ background: "var(--bg-subtle)", color: "var(--text-primary)" }}
              >
                ← Назад
              </button>
              <button
                type="button"
                onClick={() => handleToggleStep(curStepIdx)}
                className="flex-1 min-h-[46px] rounded-[18px] text-sm font-extrabold cursor-pointer tap-scale glass-btn-orange"
                style={{
                  background: isDone ? "var(--status-good)" : "var(--brand-primary)",
                  color: isDone ? "#FFFFFF" : "var(--text-on-brand)",
                }}
              >
                {curStepIdx === recipe.steps.length - 1
                  ? isDone
                    ? "Ужин готов ✓"
                    : "Завершить ужин ✓"
                  : "Готово, дальше →"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 6A. DEFAULT: RECIPE DETAIL + HYBRID STEP FEED (DEC-009)
  return (
    <div
      className="flex-1 flex flex-col relative overflow-hidden"
      style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}
    >
      <div className="flex-1 overflow-y-auto no-scrollbar pb-28">
        <div className="px-3 pt-3">
          <div className="relative rounded-[24px] overflow-hidden h-[176px] bg-[#F1ECE6]">
            <img
              src={recipe.image_url}
              alt={recipe.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onBack}
                className="px-3 py-1.5 rounded-full glass-pill-dark text-xs font-bold text-white inline-flex items-center gap-1 cursor-pointer tap-scale"
              >
                <IconBack size={14} color="#FFFFFF" /> Рецепты
              </button>
              <div className="flex items-center gap-1.5">
                <span className="px-2.5 py-1.5 rounded-full glass-pill-dark text-xs font-bold text-white inline-flex items-center gap-1 tnum">
                  <IconClock size={12} color="#FFFFFF" /> {recipe.cooking_time_min} мин ·{" "}
                  {recipe.kcal_per_portion} ккал
                </span>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(recipe)}
                  aria-label={isFavorite ? "Убрать из избранного" : "Добавить в избранное"}
                  aria-pressed={isFavorite}
                  className="w-8 h-8 rounded-full glass-pill-dark flex items-center justify-center cursor-pointer tap-scale"
                >
                  <IconHeart
                    size={14}
                    color={isFavorite ? "#FF6B2B" : "#FFFFFF"}
                    filled={isFavorite}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 pt-3 space-y-3">
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold leading-tight">{recipe.title}</h2>
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-bold"
                style={{
                  color: recipe.missing_ingredients.length
                    ? "var(--brand-on-soft)"
                    : "var(--status-good)",
                }}
              >
                {recipe.missing_ingredients.length === 0
                  ? `Все ${pluralRu(recipe.ingredients.length, ["продукт", "продукта", "продуктов"])} дома`
                  : `Есть ${recipe.available_ingredients.length} из ${recipe.ingredients.length}`}
              </span>
              <div
                className="inline-flex gap-1 p-0.5 rounded-xl"
                style={{ background: "var(--bg-subtle)" }}
              >
                {[1, 2, 3].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onSetPortions(p)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold tnum cursor-pointer"
                    style={{
                      background: portions === p ? "var(--bg-surface)" : "transparent",
                      color:
                        portions === p ? "var(--brand-primary)" : "var(--text-secondary)",
                    }}
                  >
                    {p} порц.
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Segmented Tabs */}
          <div
            className="grid grid-cols-2 p-1 rounded-2xl"
            style={{ background: "var(--bg-subtle)" }}
          >
            <button
              type="button"
              onClick={() => setTab("ingredients")}
              className="py-2 text-xs font-extrabold rounded-xl cursor-pointer transition"
              style={{
                background: tab === "ingredients" ? "var(--bg-surface)" : "transparent",
              }}
            >
              Ингредиенты ({recipe.ingredients.length})
            </button>
            <button
              type="button"
              onClick={handleStartCooking}
              className="py-2 text-xs font-extrabold rounded-xl cursor-pointer transition"
              style={{
                background: tab === "steps" ? "var(--bg-surface)" : "transparent",
              }}
            >
              Пошагово ({recipe.steps.length})
            </button>
          </div>

          {tab === "ingredients" ? (
            <>
              <div className="space-y-1.5">
                <div className="px-1 text-xs font-bold" style={{ color: "var(--status-good)" }}>
                  Уже есть дома ({recipe.available_ingredients.length})
                </div>
                <div
                  className="rounded-[20px] overflow-hidden"
                  style={{ background: "var(--bg-surface)" }}
                >
                  {recipe.available_ingredients.map((ing, i) => {
                    const pVis = resolveProductVisual(
                      ing.canonical_name_ru || ing.name,
                      ing.category
                    );
                    return (
                      <div
                        key={ing.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        style={{
                          borderTop: i > 0 ? "1px solid var(--border-hairline)" : "none",
                        }}
                      >
                        <span className="inline-flex items-center gap-2.5 font-semibold min-w-0">
                          <span className="relative shrink-0">
                            <img
                              src={ing.visual_url || pVis.imageUrl}
                              alt=""
                              width={28}
                              height={28}
                              className="w-7 h-7 rounded-[9px] object-cover bg-[#F1ECE6]"
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full flex items-center justify-center absolute -bottom-0.5 -right-0.5 border border-white"
                              style={{ background: "var(--status-good)" }}
                            >
                              <IconCheck size={8} color="#FFFFFF" />
                            </span>
                          </span>
                          <span className="truncate">{ing.name}</span>
                        </span>
                        <span
                          className="font-bold tnum shrink-0"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {fmtAmount(ing.amount_per_portion * portions)} {ing.unit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {recipe.missing_ingredients.length > 0 && (
                <div className="space-y-1.5">
                  <div
                    className="px-1 text-xs font-bold"
                    style={{ color: "var(--brand-primary)" }}
                  >
                    Чего не хватает ({recipe.missing_ingredients.length})
                  </div>
                  <div
                    className="rounded-[20px] overflow-hidden"
                    style={{ background: "var(--bg-surface)" }}
                  >
                    {recipe.missing_ingredients.map((ing, i) => {
                      const inBag = shoppingItems.some(
                        (s) => s.key === ing.canonical_name_ru
                      );
                      const pVis = resolveProductVisual(
                        ing.canonical_name_ru || ing.name,
                        ing.category
                      );
                      return (
                        <div
                          key={ing.id}
                          className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                          style={{
                            borderTop: i > 0 ? "1px solid var(--border-hairline)" : "none",
                          }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={ing.visual_url || pVis.imageUrl}
                              alt=""
                              width={28}
                              height={28}
                              className="w-7 h-7 rounded-[9px] object-cover bg-[#F1ECE6] shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-bold truncate">{ing.name}</div>
                              <div className="tnum" style={{ color: "var(--text-secondary)" }}>
                                {fmtAmount(ing.amount_per_portion * portions)} {ing.unit}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleShopItem(ing.canonical_name_ru, ing.name)}
                            className="px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer tap-scale shrink-0"
                            style={{
                              background: inBag
                                ? "var(--status-good-soft)"
                                : "var(--brand-soft)",
                              color: inBag ? "var(--status-good)" : "var(--brand-on-soft)",
                            }}
                          >
                            {inBag ? (
                              <>
                                <IconCheck size={12} color="var(--status-good)" /> В списке
                              </>
                            ) : (
                              <>
                                <IconBag size={12} color="var(--brand-on-soft)" /> В покупки
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Prep Gear Bar + 1-tap Focus Mode */}
              <div
                className="p-3 rounded-[20px] space-y-2"
                style={{ background: "var(--bg-surface)" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-bold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Понадобится на столе
                  </span>
                  <button
                    type="button"
                    onClick={() => setFocusMode(true)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer tap-scale inline-flex items-center gap-1"
                    style={{
                      background: "var(--brand-soft)",
                      color: "var(--brand-on-soft)",
                    }}
                  >
                    Фокус-режим →
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {recipe.prep_gear.map((g, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold"
                      style={{ background: "var(--bg-canvas)" }}
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>

              {/* Hybrid Step Feed */}
              <div className="space-y-2.5">
                {recipe.steps.map((st, idx) => {
                  const isAct = idx === curStepIdx;
                  const done = doneSteps.includes(idx);

                  if (isAct) {
                    return (
                      <div
                        key={idx}
                        className="p-3.5 rounded-[22px] space-y-3 border"
                        style={{
                          background: "var(--bg-surface)",
                          borderColor: "var(--brand-primary)",
                          boxShadow: `0 8px 22px rgba(232,76,16,${dark ? "0.18" : "0.10"})`,
                        }}
                      >
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={(e) => handleToggleStep(idx, e)}
                            aria-label="Отметить шаг выполненным"
                            className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs font-extrabold mt-0.5 cursor-pointer tap-scale"
                            style={{
                              background: done
                                ? "var(--status-good)"
                                : "var(--brand-primary)",
                              color: dark && !done ? "#160D08" : "#FFFFFF",
                            }}
                          >
                            {done ? <IconCheck size={12} color="#FFFFFF" /> : idx + 1}
                          </button>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="text-xs font-extrabold"
                                style={{ color: "var(--brand-primary)" }}
                              >
                                {st.title}
                              </span>
                              <span
                                className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                                style={{
                                  background: "var(--brand-soft)",
                                  color: "var(--brand-on-soft)",
                                }}
                              >
                                {st.visual.heat_label}
                              </span>
                            </div>
                            <p className="text-[13px] leading-snug">{st.instruction}</p>
                          </div>
                        </div>

                        <StepVisualCard
                          visual={st.visual}
                          dark={dark}
                          recipeIngredients={recipe.ingredients}
                        />

                        {st.visual.timer_sec > 0 && (
                          <div className="pt-0.5 flex items-center justify-between gap-2">
                            <span className="f-mono text-xs font-extrabold">
                              Таймер: {fmtTime(timerSec)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (timerSec === 0) setTimerSec(st.visual.timer_sec);
                                setTimerRunning((r) => !r);
                              }}
                              className="px-3 py-1.5 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer tap-scale"
                              style={{
                                background: "var(--brand-soft)",
                                color: "var(--brand-on-soft)",
                              }}
                            >
                              {timerRunning ? (
                                <>
                                  <IconPause size={11} color="var(--brand-on-soft)" /> Пауза
                                </>
                              ) : (
                                <>
                                  <IconPlay size={11} color="var(--brand-on-soft)" /> Старт
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={idx}
                      onClick={() => setActiveStep(idx)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setActiveStep(idx);
                      }}
                      className="w-full p-3 rounded-[18px] text-left flex items-center gap-2.5 cursor-pointer tap-scale transition"
                      style={{
                        background: "var(--bg-surface)",
                        opacity: done ? 0.68 : 0.96,
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => handleToggleStep(idx, e)}
                        className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs font-extrabold cursor-pointer"
                        style={{
                          background: done ? "var(--status-good)" : "var(--bg-subtle)",
                          color: done ? "#FFFFFF" : "var(--text-primary)",
                        }}
                      >
                        {done ? <IconCheck size={12} color="#FFFFFF" /> : idx + 1}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className={`text-xs font-bold truncate ${done ? "line-through" : ""}`}>
                          {st.title}
                        </div>
                        <div
                          className="text-[11px] truncate"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {st.visual.vessel} · {st.visual.tool}
                        </div>
                      </div>
                      <span
                        className="text-[11px] font-bold shrink-0"
                        style={{ color: "var(--brand-primary)" }}
                      >
                        Схема
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Rating + H1 Low-rating reasons */}
              <div
                className="p-4 rounded-[22px] space-y-2.5"
                style={{ background: "var(--bg-surface)" }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">Как получился ужин?</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-label={`Оценка ${n} из 5`}
                        onClick={() => handleRating(n)}
                        className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer tap-scale"
                        style={{
                          background:
                            rating >= n ? "var(--brand-soft)" : "var(--bg-subtle)",
                        }}
                      >
                        <IconStar
                          size={15}
                          color={
                            rating >= n ? "var(--brand-primary)" : "var(--text-secondary)"
                          }
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {rating > 0 && rating <= 3 && (
                  <div
                    className="space-y-1.5 pt-2 border-t"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    <div
                      className="text-[11px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Что пошло не так?
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {LOW_RATING_REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => handleLowReason(reason)}
                          className="px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer"
                          style={{
                            background:
                              lowReason === reason
                                ? "var(--brand-primary)"
                                : "var(--bg-subtle)",
                            color:
                              lowReason === reason
                                ? "var(--text-on-brand)"
                                : "var(--text-primary)",
                          }}
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Floating Liquid Glass Dock */}
      <div className="absolute bottom-0 inset-x-0 px-3.5 pb-4 pt-2 z-20 pointer-events-none">
        <div
          className={`p-2 rounded-[26px] pointer-events-auto ${
            dark ? "glass-dock-dark" : "glass-dock-light"
          }`}
        >
          {tab === "ingredients" ? (
            <button
              type="button"
              onClick={handleStartCooking}
              className="w-full min-h-[50px] rounded-[20px] text-[15px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-scale glass-btn-orange"
              style={{
                background: "var(--brand-primary)",
                color: "var(--text-on-brand)",
              }}
            >
              <IconFlame size={16} color="var(--text-on-brand)" /> Готовлю это
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setFocusMode(true)}
              className="w-full min-h-[48px] rounded-[20px] text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-scale glass-btn-orange"
              style={{
                background: "var(--brand-primary)",
                color: "var(--text-on-brand)",
              }}
            >
              Включить Фокус-режим у плиты →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
