"use client";

import React, { useState } from "react";
import { resolveProductVisual } from "@integrations/product-catalog";
import type {
  AllergenId,
  ExperimentFlags,
  GeneratedRecipe,
} from "@integrations/schemas";
import { ALLERGEN_OPTIONS, TASTE_PREF_OPTIONS } from "@/lib/demo-data";
import { pluralRu } from "@/lib/format-ru";
import {
  IconBack,
  IconBag,
  IconCamera,
  IconChevron,
  IconDownload,
  IconGift,
  IconHeart,
  IconHome,
  IconMoon,
  IconShield,
  IconSun,
  IconX,
} from "../Icons";

export interface ScanHistoryItem {
  id: string;
  when: string;
  itemsCount: number;
  preview: string;
}

interface ProfileScreenProps {
  dark: boolean;
  isPremium: boolean;
  scansUsed: number;
  participantCode: string | null;
  favorites: GeneratedRecipe[];
  shoppingItems: Array<{ key: string; name: string }>;
  scanHistory: ScanHistoryItem[];
  allergens: AllergenId[];
  portions: number;
  tastePrefs: string[];
  experimentFlags: ExperimentFlags;
  onBack: () => void;
  onOpenCamera: () => void;
  onOpenPaywall: () => void;
  onOpenAllergens: () => void;
  onOpenRecipes: () => void;
  onOpenRecipe: (recipe: GeneratedRecipe) => void;
  onToggleFavorite: (recipe: GeneratedRecipe) => void;
  onRemoveShopItem: (key: string, name: string) => void;
  onToggleAllergen: (id: AllergenId) => void;
  onSetPortions: (p: number) => void;
  onToggleTastePref: (id: string) => void;
  onSetDark: (dark: boolean) => void;
  onUpdateFlags: (patch: Partial<ExperimentFlags>) => void;
  onShowToast: (msg: string) => void;
}

export function ProfileScreen({
  dark,
  isPremium,
  scansUsed,
  participantCode,
  favorites,
  shoppingItems,
  scanHistory,
  allergens,
  portions,
  tastePrefs,
  experimentFlags,
  onBack,
  onOpenCamera,
  onOpenPaywall,
  onOpenAllergens,
  onOpenRecipes,
  onOpenRecipe,
  onToggleFavorite,
  onRemoveShopItem,
  onToggleAllergen,
  onSetPortions,
  onToggleTastePref,
  onSetDark,
  onUpdateFlags,
  onShowToast,
}: ProfileScreenProps) {
  const [tab, setTab] = useState<"my" | "food" | "settings">("my");
  const [notifEnabled, setNotifEnabled] = useState(true);

  const activeAllergens = ALLERGEN_OPTIONS.filter((a) => allergens.includes(a.id));
  const usedDisplay = Math.min(3, scansUsed);

  return (
    <div
      className="flex-1 flex flex-col relative overflow-hidden"
      style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}
    >
      {/* Glass Sticky Header */}
      <div
        className={`px-4 pt-3 pb-2.5 flex items-center justify-between gap-2 z-10 ${
          dark ? "glass-header-dark" : "glass-header-light"
        }`}
      >
        <button
          type="button"
          onClick={onBack}
          className={`px-2.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 cursor-pointer tap-scale ${
            dark ? "glass-dock-dark" : "glass-pill-light"
          }`}
        >
          <IconBack size={14} /> Главная
        </button>
        <span className="text-sm font-extrabold">Профиль</span>
        <button
          type="button"
          onClick={() => onSetDark(!dark)}
          aria-label="Сменить тему"
          className={`w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer tap-scale ${
            dark ? "glass-dock-dark" : "glass-pill-light"
          }`}
          style={{ color: "var(--brand-primary)" }}
        >
          {dark ? <IconSun size={15} /> : <IconMoon size={15} />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-1 pb-28 space-y-3.5">
        {/* User + Subscription Card in Warm Orange Liquid Glass (DEC-010) */}
        <div
          className={`rounded-[24px] p-4 space-y-3 ${
            dark ? "fridge-shelf-dark" : "fridge-shelf-light"
          }`}
        >
          <div className="relative z-[1] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-black text-white shrink-0"
                style={{
                  background: "linear-gradient(145deg, #FF7D42 0%, #E84C10 65%, #C93905 100%)",
                  boxShadow:
                    "0 6px 14px rgba(232,76,16,0.32), inset 0 1px 0 rgba(255,255,255,0.5)",
                }}
              >
                Я
              </div>
              <div className="min-w-0">
                <div className="text-[16px] font-extrabold leading-tight truncate">
                  {participantCode ? `Участник ${participantCode}` : "Твоя кухня"}
                </div>
                <div
                  className="text-[11px] font-medium truncate"
                  style={{ color: dark ? "#CCB7AC" : "#66554C" }}
                >
                  {pluralRu(scansUsed, ["скан", "скана", "сканов"])} с ХолодOS
                </div>
              </div>
            </div>
            <span
              className="px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0"
              style={{
                background: isPremium
                  ? "var(--status-good-soft)"
                  : dark
                    ? "rgba(255,255,255,0.12)"
                    : "rgba(255,255,255,0.86)",
                color: isPremium ? "var(--status-good)" : "var(--brand-on-soft)",
              }}
            >
              {isPremium ? "Premium" : "Базовый"}
            </span>
          </div>

          {isPremium ? (
            <div
              className="relative z-[1] p-3 rounded-[16px] flex items-center justify-between gap-2"
              style={{
                background: dark
                  ? "rgba(50,215,116,0.12)"
                  : "rgba(255,255,255,0.74)",
              }}
            >
              <div className="min-w-0">
                <div
                  className="text-xs font-extrabold"
                  style={{ color: "var(--status-good)" }}
                >
                  ХолодOS Premium активен
                </div>
                <div
                  className="text-[11px]"
                  style={{ color: dark ? "#CCB7AC" : "#66554C" }}
                >
                  Безлимит рецептов · бесплатный доступ пилота
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenPaywall}
                className="text-[11px] font-bold shrink-0 cursor-pointer"
                style={{ color: "var(--brand-primary)" }}
              >
                Тариф
              </button>
            </div>
          ) : (
            <div
              className="relative z-[1] p-3 rounded-[16px] space-y-2"
              style={{
                background: dark ? "rgba(0,0,0,0.24)" : "rgba(255,255,255,0.74)",
              }}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold">Тестовые сканы</span>
                <span
                  className="font-extrabold f-mono"
                  style={{ color: "var(--status-good)" }}
                >
                  Безлимит ({scansUsed} пройдено)
                </span>
              </div>
              <div
                className="h-1.5 rounded-full overflow-hidden"
                style={{
                  background: dark
                    ? "rgba(255,255,255,0.12)"
                    : "rgba(232,76,16,0.14)",
                }}
              >
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.round((usedDisplay / 3) * 100)}%`,
                    background:
                      "linear-gradient(90deg, #FF8A4C 0%, var(--brand-primary) 100%)",
                  }}
                />
              </div>
              <button
                type="button"
                onClick={onOpenPaywall}
                className="w-full min-h-[36px] rounded-[12px] text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer tap-scale glass-btn-orange"
                style={{
                  background: "var(--brand-primary)",
                  color: "var(--text-on-brand)",
                }}
              >
                Подключить Premium · 249 ₽/мес →
              </button>
            </div>
          )}

          <span
            className={`pointer-events-none absolute left-3 right-3 bottom-[4.5px] h-[1px] rounded-full ${
              dark ? "fridge-shelf-rim-dark" : "fridge-shelf-rim-light"
            }`}
          />
        </div>

        {/* Segmented Tabs */}
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-[16px]"
          style={{ background: "var(--bg-subtle)" }}
        >
          {(
            [
              { id: "my", label: "Моё" },
              { id: "food", label: "Питание" },
              { id: "settings", label: "Настройки" },
            ] as const
          ).map((tb) => {
            const act = tab === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setTab(tb.id)}
                className="py-1.5 rounded-[12px] text-xs font-extrabold cursor-pointer transition"
                style={{
                  background: act ? "var(--bg-surface)" : "transparent",
                  color: act ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                {tb.label}
              </button>
            );
          })}
        </div>

        {tab === "my" && (
          <>
            {/* Favorites */}
            <div className="space-y-2">
              <div className="px-1 flex items-center justify-between">
                <span
                  className="text-xs font-extrabold uppercase tracking-wide"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Избранные рецепты ({favorites.length})
                </span>
                <button
                  type="button"
                  onClick={onOpenRecipes}
                  className="text-xs font-bold cursor-pointer"
                  style={{ color: "var(--brand-primary)" }}
                >
                  Все блюда
                </button>
              </div>
              {favorites.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {favorites.map((r) => (
                    <div
                      key={r.id}
                      className="relative overflow-hidden rounded-[20px]"
                      style={{ background: "var(--bg-surface)" }}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenRecipe(r)}
                        className="w-full text-left cursor-pointer tap-scale block"
                      >
                        <div className="relative h-[86px] bg-[#F1ECE6]">
                          <img
                            src={r.image_url}
                            alt={r.title}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full glass-pill-dark text-[10px] font-bold text-white tnum">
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
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(r)}
                        aria-label="Убрать из избранного"
                        className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full glass-pill-dark flex items-center justify-center cursor-pointer tap-scale"
                      >
                        <IconHeart size={13} color="#FF6B2B" filled />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  className="p-4 rounded-[20px] text-center space-y-1.5"
                  style={{ background: "var(--bg-surface)" }}
                >
                  <div className="text-xs font-bold">Пока нет избранных рецептов</div>
                  <div className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                    Нажми на сердечко в карточке блюда, чтобы не потерять его
                  </div>
                </div>
              )}
            </div>

            {/* Shopping List */}
            <div
              className="p-3.5 rounded-[20px] space-y-2"
              style={{ background: "var(--bg-surface)" }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold inline-flex items-center gap-1.5">
                  <IconBag size={14} color="var(--brand-primary)" /> Список покупок
                </span>
                <span
                  className="text-[11px] font-bold f-mono"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {shoppingItems.length} шт.
                </span>
              </div>
              {shoppingItems.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {shoppingItems.map((it) => {
                    const pVis = resolveProductVisual(it.key || it.name);
                    return (
                      <button
                        key={it.key}
                        type="button"
                        onClick={() => onRemoveShopItem(it.key, it.name)}
                        className="pl-1 pr-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer tap-scale"
                        style={{
                          background: "var(--brand-soft)",
                          color: "var(--brand-on-soft)",
                        }}
                      >
                        <img
                          src={pVis.imageUrl}
                          alt=""
                          width={18}
                          height={18}
                          className="w-[18px] h-[18px] rounded-full object-cover bg-[#F1ECE6] shrink-0"
                        />
                        {it.name} <IconX size={11} color="var(--brand-on-soft)" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                  Недостающие продукты из рецептов появятся здесь автоматически
                </div>
              )}
            </div>

            {/* Scan History */}
            <div className="space-y-2">
              <div
                className="px-1 text-xs font-extrabold uppercase tracking-wide"
                style={{ color: "var(--text-secondary)" }}
              >
                История сканирований
              </div>
              <div
                className="rounded-[20px] overflow-hidden"
                style={{ background: "var(--bg-surface)" }}
              >
                {scanHistory.length > 0 ? (
                  scanHistory.map((sc, idx) => (
                    <div
                      key={sc.id}
                      className="px-3.5 py-3 flex items-center justify-between gap-2"
                      style={{
                        borderTop: idx > 0 ? "1px solid var(--border-hairline)" : "none",
                      }}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold">{sc.when}</span>
                          <span
                            className="px-1.5 py-0.5 rounded-md text-[10px] font-bold tnum"
                            style={{
                              background: "var(--bg-subtle)",
                              color: "var(--text-secondary)",
                            }}
                          >
                            {sc.itemsCount} прод.
                          </span>
                        </div>
                        <div
                          className="text-[11px] truncate"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {sc.preview}
                        </div>
                      </div>
                      <IconChevron size={15} color="var(--text-secondary)" />
                    </div>
                  ))
                ) : (
                  <div
                    className="p-4 text-center text-[11px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Здесь появятся твои сканирования холодильника
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {tab === "food" && (
          <>
            <div
              className="p-3.5 rounded-[20px] space-y-2.5"
              style={{ background: "var(--bg-surface)" }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold inline-flex items-center gap-1.5">
                  <IconShield
                    size={14}
                    color={
                      allergens.length ? "var(--status-good)" : "var(--text-secondary)"
                    }
                  />
                  Аллергены и стоп-лист
                </span>
                <button
                  type="button"
                  onClick={onOpenAllergens}
                  className="text-xs font-bold cursor-pointer"
                  style={{ color: "var(--brand-primary)" }}
                >
                  Настроить →
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeAllergens.length > 0 ? (
                  activeAllergens.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => onToggleAllergen(a.id)}
                      className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer tap-scale"
                      style={{
                        background: "var(--status-good-soft)",
                        color: "var(--status-good)",
                      }}
                    >
                      Без: {a.label.toLowerCase()} <IconX size={11} />
                    </button>
                  ))
                ) : (
                  <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                    Ограничений нет — показываем все рецепты
                  </span>
                )}
              </div>
            </div>

            <div
              className="p-3.5 rounded-[20px] space-y-2.5"
              style={{ background: "var(--bg-surface)" }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold">Порции по умолчанию</span>
                <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                  для расчёта граммов
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[1, 2, 3].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onSetPortions(p)}
                    className="py-2 rounded-xl text-xs font-extrabold cursor-pointer tap-scale"
                    style={{
                      background:
                        portions === p ? "var(--brand-soft)" : "var(--bg-subtle)",
                      color:
                        portions === p ? "var(--brand-on-soft)" : "var(--text-primary)",
                      boxShadow:
                        portions === p
                          ? "inset 0 0 0 1.5px var(--brand-primary)"
                          : "none",
                    }}
                  >
                    {p} чел.
                  </button>
                ))}
              </div>
            </div>

            <div
              className="p-3.5 rounded-[20px] space-y-2.5"
              style={{ background: "var(--bg-surface)" }}
            >
              <div className="text-xs font-extrabold">Предпочтения на ужин</div>
              <div className="flex flex-wrap gap-1.5">
                {TASTE_PREF_OPTIONS.map((opt) => {
                  const on = tastePrefs.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onToggleTastePref(opt.id)}
                      className="px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer tap-scale"
                      style={{
                        background: on ? "var(--brand-soft)" : "var(--bg-subtle)",
                        color: on ? "var(--brand-on-soft)" : "var(--text-secondary)",
                        boxShadow: on
                          ? "inset 0 0 0 1px var(--brand-primary)"
                          : "none",
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="p-3.5 rounded-[20px] flex items-center justify-between gap-3 opacity-85"
              style={{ background: "var(--bg-surface)" }}
            >
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs font-extrabold">Профили членов семьи</div>
                <div className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                  Раздельные вкусы и аллергии в одном холодильнике
                </div>
              </div>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0"
                style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}
              >
                Скоро
              </span>
            </div>
          </>
        )}

        {tab === "settings" && (
          <>
            <div
              className="rounded-[20px] overflow-hidden"
              style={{ background: "var(--bg-surface)" }}
            >
              <div className="px-3.5 py-3 flex items-center justify-between gap-2">
                <div className="text-xs font-bold">Тема оформления</div>
                <div
                  className="inline-flex gap-1 p-0.5 rounded-xl"
                  style={{ background: "var(--bg-subtle)" }}
                >
                  <button
                    type="button"
                    onClick={() => onSetDark(false)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                    style={{
                      background: !dark ? "var(--bg-surface)" : "transparent",
                      color: !dark ? "var(--text-primary)" : "var(--text-secondary)",
                    }}
                  >
                    День
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetDark(true)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                    style={{
                      background: dark ? "var(--bg-surface)" : "transparent",
                      color: dark ? "var(--text-primary)" : "var(--text-secondary)",
                    }}
                  >
                    Вечер
                  </button>
                </div>
              </div>

              <div
                className="px-3.5 py-3 flex items-center justify-between gap-2"
                style={{ borderTop: "1px solid var(--border-hairline)" }}
              >
                <div className="text-xs font-bold">Съёмка холодильника</div>
                <div
                  className="inline-flex gap-1 p-0.5 rounded-xl"
                  style={{ background: "var(--bg-subtle)" }}
                >
                  <button
                    type="button"
                    onClick={() => onUpdateFlags({ capture_mode: "multi_shelf" })}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                    style={{
                      background:
                        experimentFlags.capture_mode === "multi_shelf"
                          ? "var(--bg-surface)"
                          : "transparent",
                    }}
                  >
                    По полкам
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateFlags({ capture_mode: "single_frame" })}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                    style={{
                      background:
                        experimentFlags.capture_mode === "single_frame"
                          ? "var(--bg-surface)"
                          : "transparent",
                    }}
                  >
                    1 кадр
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setNotifEnabled((v) => !v);
                  onShowToast(!notifEnabled ? "Напоминания включены" : "Напоминания выключены");
                }}
                className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left cursor-pointer"
                style={{ borderTop: "1px solid var(--border-hairline)" }}
              >
                <div>
                  <div className="text-xs font-bold">Напоминать про продукты</div>
                  <div className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                    Вечером, чтобы ничего не пропало
                  </div>
                </div>
                <span
                  className="w-10 h-6 rounded-full p-0.5 inline-flex items-center transition-all shrink-0"
                  style={{
                    background: notifEnabled ? "var(--brand-primary)" : "var(--bg-subtle)",
                    justifyContent: notifEnabled ? "flex-end" : "flex-start",
                  }}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow" />
                </span>
              </button>
            </div>

            {/* Referral Card */}
            <div
              className={`p-3.5 rounded-[20px] flex items-center justify-between gap-3 ${
                dark ? "fridge-shelf-dark" : "fridge-shelf-light"
              }`}
            >
              <div className="relative z-[1] flex items-center gap-2.5 min-w-0">
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: "var(--brand-soft)", color: "var(--brand-on-soft)" }}
                >
                  <IconGift size={17} />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold">Месяц Premium за друга</div>
                  <div
                    className="text-[11px] truncate"
                    style={{ color: dark ? "#CCB7AC" : "#66554C" }}
                  >
                    Поделись ссылкой — подарим обоим
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(window.location.origin).catch(() => {});
                  }
                  onShowToast("Ссылка приглашения скопирована");
                }}
                className="relative z-[1] px-3 py-1.5 rounded-full text-[11px] font-extrabold shrink-0 cursor-pointer tap-scale"
                style={{ background: "var(--bg-surface)", color: "var(--brand-primary)" }}
              >
                Позвать
              </button>
            </div>

            {/* Experiment Flags & VKRS Analytics Export */}
            <div
              className="p-3.5 rounded-[20px] space-y-2.5"
              style={{ background: "var(--bg-surface)" }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold">Режим эксперимента (ВКРС)</span>
                <span
                  className="text-[10px] font-bold f-mono"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {participantCode || "guest"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateFlags({
                      recipes_shown_count:
                        experimentFlags.recipes_shown_count === 5 ? 3 : 5,
                    })
                  }
                  className="p-2 rounded-xl font-bold text-left cursor-pointer"
                  style={{ background: "var(--bg-canvas)" }}
                >
                  <div style={{ color: "var(--text-secondary)" }}>Карточек (M-H1)</div>
                  <div>{pluralRu(experimentFlags.recipes_shown_count, ["рецепт", "рецепта", "рецептов"])}</div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateFlags({
                      show_coverage_indicator: !experimentFlags.show_coverage_indicator,
                    })
                  }
                  className="p-2 rounded-xl font-bold text-left cursor-pointer"
                  style={{ background: "var(--bg-canvas)" }}
                >
                  <div style={{ color: "var(--text-secondary)" }}>Покрытие (A-H2)</div>
                  <div>{experimentFlags.show_coverage_indicator ? "Вкл" : "Скрыто"}</div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateFlags({
                      recipe_mode:
                        experimentFlags.recipe_mode === "ru_structured"
                          ? "baseline_llm"
                          : "ru_structured",
                    })
                  }
                  className="p-2 rounded-xl font-bold text-left cursor-pointer col-span-2"
                  style={{ background: "var(--bg-canvas)" }}
                >
                  <div style={{ color: "var(--text-secondary)" }}>Режим промпта (A-H1)</div>
                  <div className="f-mono">{experimentFlags.recipe_mode}</div>
                </button>
              </div>

              <button
                type="button"
                onClick={async () => {
                  try {
                    let res = await fetch("/api/telemetry?format=csv");
                    if (res.status === 401) {
                      const key = window.prompt("Введите ключ выгрузки (TELEMETRY_EXPORT_KEY):");
                      if (!key) return;
                      res = await fetch("/api/telemetry?format=csv", {
                        headers: { "x-telemetry-key": key.trim() },
                      });
                    }
                    if (!res.ok) {
                      onShowToast("Доступ к выгрузке телеметрии закрыт ключом");
                      return;
                    }
                    const blob = await res.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "holodos-telemetry.csv";
                    a.click();
                    URL.revokeObjectURL(url);
                  } catch {
                    onShowToast("Не удалось скачать CSV телеметрии");
                  }
                }}
                className="w-full py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-scale"
                style={{ background: "var(--bg-subtle)", color: "var(--text-primary)" }}
              >
                <IconDownload size={14} /> Скачать CSV телеметрии
              </button>
            </div>
          </>
        )}
      </div>

      {/* Bottom Floating Dock */}
      <div className="absolute bottom-0 inset-x-0 px-3.5 pb-4 pt-2 z-20 pointer-events-none">
        <div
          className={`p-2 rounded-[26px] pointer-events-auto ${
            dark ? "glass-dock-dark" : "glass-dock-light"
          }`}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              aria-label="На главную"
              className="w-[48px] h-[48px] rounded-[18px] flex items-center justify-center cursor-pointer tap-scale shrink-0"
              style={{ background: "var(--brand-soft)", color: "var(--brand-on-soft)" }}
            >
              <IconHome size={18} />
            </button>
            <button
              type="button"
              onClick={onOpenCamera}
              className="flex-1 min-h-[48px] rounded-[18px] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer tap-scale glass-btn-orange"
              style={{
                background: "var(--brand-primary)",
                color: "var(--text-on-brand)",
              }}
            >
              <IconCamera size={17} /> Снять холодильник
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
