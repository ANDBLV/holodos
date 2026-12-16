"use client";

import React, { useRef, useState } from "react";
import type { AllergenId, CompressedImage } from "@integrations/schemas";
import { ALLERGEN_OPTIONS } from "@/lib/demo-data";
import { IconCamera, IconCheck, IconGallery } from "../Icons";
import { ServiceGraphicSVG } from "../ServiceGraphicSVG";

export type ServiceStateKind =
  | "allergens"
  | "no-camera"
  | "empty-scan"
  | "network-error"
  | "paywall";

interface ServiceScreensProps {
  dark: boolean;
  kind: ServiceStateKind;
  scansUsed: number;
  allergens: AllergenId[];
  savedPhotos: CompressedImage[];
  errorDetail?: string | null;
  onToggleAllergen: (id: AllergenId) => void;
  onClearAllergens: () => void;
  onDoneAllergens: () => void;
  onUploadFromGallery: (files: File[]) => void;
  onOpenCamera: () => void;
  onOpenManualHitl: () => void;
  onRetryNetwork: () => void;
  onDismissPaywall: () => void;
  onAcceptPilotPaywall: (plan: "month" | "year") => void;
}

export function ServiceScreens({
  dark,
  kind,
  scansUsed,
  allergens,
  savedPhotos,
  errorDetail,
  onToggleAllergen,
  onClearAllergens,
  onDoneAllergens,
  onUploadFromGallery,
  onOpenCamera,
  onOpenManualHitl,
  onRetryNetwork,
  onDismissPaywall,
  onAcceptPilotPaywall,
}: ServiceScreensProps) {
  const [plan, setPlan] = useState<"month" | "year">("month");
  const galleryRef = useRef<HTMLInputElement | null>(null);

  if (kind === "allergens") {
    return (
      <div
        className="flex-1 flex flex-col relative overflow-hidden"
        style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}
      >
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-4 pb-28 space-y-3.5">
          <div
            className="p-4 rounded-[24px] space-y-2 text-center"
            style={{ background: "var(--bg-surface)" }}
          >
            <ServiceGraphicSVG kind="allergens" dark={dark} />
            <h2 className="text-lg font-extrabold leading-tight">
              Что исключить из рецептов?
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Выбери аллергены или продукты, которые ты не ешь — серверная проверка жёстко отсеет неподходящие блюда.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {ALLERGEN_OPTIONS.map((opt) => {
              const sel = allergens.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onToggleAllergen(opt.id)}
                  className="p-3 rounded-[18px] text-left cursor-pointer tap-scale border transition space-y-0.5"
                  style={{
                    background: sel ? "var(--brand-soft)" : "var(--bg-surface)",
                    borderColor: sel ? "var(--brand-primary)" : "var(--border-hairline)",
                  }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="text-xs font-extrabold"
                      style={{ color: sel ? "var(--brand-on-soft)" : "var(--text-primary)" }}
                    >
                      {opt.label}
                    </span>
                    <span
                      className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        background: sel ? "var(--brand-primary)" : "var(--bg-subtle)",
                      }}
                    >
                      {sel && <IconCheck size={10} color="#FFFFFF" />}
                    </span>
                  </div>
                  <div className="text-[10px] leading-snug" style={{ color: "var(--text-secondary)" }}>
                    {opt.sub}
                  </div>
                </button>
              );
            })}
          </div>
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
                onClick={onClearAllergens}
                className="min-h-[46px] px-3.5 rounded-[18px] text-xs font-bold cursor-pointer tap-scale"
                style={{ background: "var(--bg-subtle)", color: "var(--text-primary)" }}
              >
                Сбросить
              </button>
              <button
                type="button"
                onClick={onDoneAllergens}
                className="flex-1 min-h-[46px] rounded-[18px] text-sm font-extrabold cursor-pointer tap-scale glass-btn-orange"
                style={{
                  background: "var(--brand-primary)",
                  color: "var(--text-on-brand)",
                }}
              >
                Сохранить ({allergens.length})
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "no-camera") {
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

        <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-6 pb-28 flex flex-col justify-center">
          <div
            className="p-5 rounded-[26px] text-center space-y-4"
            style={{ background: "var(--bg-surface)" }}
          >
            <ServiceGraphicSVG kind="no-camera" dark={dark} />
            <div className="space-y-1.5">
              <h2 className="text-lg font-extrabold leading-tight">
                Камера сейчас недоступна
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                Ничего страшного — выбери готовое фото холодильника из галереи или отметь продукты вручную.
              </p>
            </div>
            <div
              className="p-3 rounded-2xl text-left text-[11px] space-y-1"
              style={{ background: "var(--bg-canvas)", color: "var(--text-secondary)" }}
            >
              <div className="font-bold" style={{ color: "var(--text-primary)" }}>
                Как включить камеру позже:
              </div>
              <div>Настройки браузера / iOS → ХолодOS → Камера → Разрешить.</div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 inset-x-0 px-3.5 pb-4 pt-2 z-20 pointer-events-none">
          <div
            className={`p-2 rounded-[26px] pointer-events-auto space-y-2 ${
              dark ? "glass-dock-dark" : "glass-dock-light"
            }`}
          >
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              className="w-full min-h-[48px] rounded-[18px] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer tap-scale glass-btn-orange"
              style={{
                background: "var(--brand-primary)",
                color: "var(--text-on-brand)",
              }}
            >
              <IconGallery size={17} /> Выбрать фото из галереи
            </button>
            <button
              type="button"
              onClick={onOpenManualHitl}
              className="w-full min-h-[42px] rounded-[16px] text-xs font-bold cursor-pointer tap-scale"
              style={{ background: "var(--bg-subtle)", color: "var(--text-primary)" }}
            >
              Ввести продукты вручную
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "empty-scan") {
    return (
      <div
        className="flex-1 flex flex-col relative overflow-hidden"
        style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}
      >
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-6 pb-28 flex flex-col justify-center">
          <div
            className="p-5 rounded-[26px] text-center space-y-4"
            style={{ background: "var(--bg-surface)" }}
          >
            <ServiceGraphicSVG kind="empty-scan" dark={dark} />
            <div className="space-y-1.5">
              <span
                className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                style={{ background: "var(--brand-soft)", color: "var(--brand-on-soft)" }}
              >
                Найдено 0 продуктов
              </span>
              <h2 className="text-lg font-extrabold leading-tight">
                В кадре слишком темно или смазано
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {errorDetail ||
                  "Не удалось разглядеть продукты на полке. Давай сделаем кадр поближе — или просто добавим 3–4 продукта руками."}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-left text-[11px]">
              <div className="p-2.5 rounded-xl" style={{ background: "var(--bg-canvas)" }}>
                <div className="font-bold">1. Ближе к полке</div>
                <div style={{ color: "var(--text-secondary)" }}>1 полка — 1 кадр</div>
              </div>
              <div className="p-2.5 rounded-xl" style={{ background: "var(--bg-canvas)" }}>
                <div className="font-bold">2. Больше света</div>
                <div style={{ color: "var(--text-secondary)" }}>Открой дверцу шире</div>
              </div>
            </div>
          </div>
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
                onClick={onOpenManualHitl}
                className="min-h-[46px] px-3.5 rounded-[18px] text-xs font-bold cursor-pointer tap-scale"
                style={{ background: "var(--bg-subtle)", color: "var(--text-primary)" }}
              >
                Вручную
              </button>
              <button
                type="button"
                onClick={onOpenCamera}
                className="flex-1 min-h-[46px] rounded-[18px] text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-scale glass-btn-orange"
                style={{
                  background: "var(--brand-primary)",
                  color: "var(--text-on-brand)",
                }}
              >
                <IconCamera size={16} /> Переснять полку
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "network-error") {
    return (
      <div
        className="flex-1 flex flex-col relative overflow-hidden"
        style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}
      >
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-6 pb-28 flex flex-col justify-center">
          <div
            className="p-5 rounded-[26px] text-center space-y-4"
            style={{ background: "var(--bg-surface)" }}
          >
            <ServiceGraphicSVG kind="network-error" dark={dark} />
            <div className="space-y-1.5">
              <h2 className="text-lg font-extrabold leading-tight">
                Связь пропала на секунду
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                Сервер подбора не ответил вовремя — но{" "}
                <strong>переснимать ничего не нужно</strong>, твои фото сохранены на устройстве.
              </p>
            </div>

            {savedPhotos.length > 0 && (
              <div
                className="p-3 rounded-2xl space-y-2 text-left"
                style={{ background: "var(--brand-soft)" }}
              >
                <div
                  className="text-[11px] font-bold"
                  style={{ color: "var(--brand-on-soft)" }}
                >
                  Сохранено и готово к повторной отправке:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {savedPhotos.map((p, i) => (
                    <span
                      key={p.id}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5"
                      style={{ background: "var(--bg-surface)" }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: "var(--status-good)" }}
                      />
                      Полка {i + 1} · <span className="f-mono opacity-70">{p.sizeKb} КБ</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="absolute bottom-0 inset-x-0 px-3.5 pb-4 pt-2 z-20 pointer-events-none">
          <div
            className={`p-2 rounded-[26px] pointer-events-auto space-y-2 ${
              dark ? "glass-dock-dark" : "glass-dock-light"
            }`}
          >
            <button
              type="button"
              onClick={onRetryNetwork}
              className="w-full min-h-[48px] rounded-[18px] text-sm font-extrabold cursor-pointer tap-scale glass-btn-orange"
              style={{
                background: "var(--brand-primary)",
                color: "var(--text-on-brand)",
              }}
            >
              Повторить попытку
            </button>
            <button
              type="button"
              onClick={onOpenManualHitl}
              className="w-full min-h-[40px] rounded-[16px] text-xs font-bold cursor-pointer tap-scale"
              style={{ background: "var(--bg-subtle)", color: "var(--text-primary)" }}
            >
              Продолжить со списком вручную
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 8.5 FAKE-DOOR PAYWALL (DEC-005 / DEC-013)
  const isMonth = plan === "month";
  return (
    <div
      className="flex-1 flex flex-col relative overflow-hidden"
      style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}
    >
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-4 pb-28 space-y-3">
        <div
          className="p-4 rounded-[26px] space-y-3.5"
          style={{ background: "var(--bg-surface)" }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <img
                src="/brand/app-icon-120.png"
                alt="ХолодOS"
                className="w-11 h-11 object-cover ios-icon-sm shrink-0"
              />
              <div>
                <div
                  className="text-[11px] font-bold"
                  style={{ color: "var(--brand-primary)" }}
                >
                  {scansUsed >= 3
                    ? "Лимит базового тарифа: 3 из 3"
                    : `Базовый тариф: ${scansUsed} из 3 сканов`}
                </div>
                <h2 className="text-base font-extrabold leading-tight">ХолодOS Плюс</h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissPaywall}
              className="px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer tap-scale"
              style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}
            >
              Позже
            </button>
          </div>

          <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Дешевле одной доставки ужина — каждый будний вечер знаешь, что приготовить из того, что уже лежит в холодильнике.
          </p>

          <ul className="space-y-2 text-xs">
            {[
              "Безлимит фото-сканов и рецептов в граммах",
              "Визуальный гид готовки + Фокус-режим у плиты",
              "Фильтр аллергенов и история любимых ужинов",
            ].map((b) => (
              <li key={b} className="flex items-center gap-2 font-semibold">
                <span
                  className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: "var(--status-good-soft)" }}
                >
                  <IconCheck size={10} color="var(--status-good)" />
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPlan("month")}
              className="p-3 rounded-2xl text-left border cursor-pointer tap-scale transition space-y-0.5"
              style={{
                background: isMonth ? "var(--brand-soft)" : "var(--bg-canvas)",
                borderColor: isMonth ? "var(--brand-primary)" : "var(--border-hairline)",
              }}
            >
              <div
                className="text-[10px] font-bold uppercase"
                style={{
                  color: isMonth ? "var(--brand-on-soft)" : "var(--text-secondary)",
                }}
              >
                Месяц
              </div>
              <div className="text-base font-extrabold tnum">
                249 ₽<span className="text-[11px] font-semibold">/мес</span>
              </div>
              <div className="text-[10px]" style={{ color: "var(--text-secondary)" }}>
                Отмена в 1 клик
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPlan("year")}
              className="p-3 rounded-2xl text-left border cursor-pointer tap-scale transition space-y-0.5"
              style={{
                background: !isMonth ? "var(--brand-soft)" : "var(--bg-canvas)",
                borderColor: !isMonth ? "var(--brand-primary)" : "var(--border-hairline)",
              }}
            >
              <div
                className="text-[10px] font-bold uppercase"
                style={{ color: !isMonth ? "var(--brand-on-soft)" : "var(--status-good)" }}
              >
                Год · −20%
              </div>
              <div className="text-base font-extrabold tnum">
                199 ₽<span className="text-[11px] font-semibold">/мес</span>
              </div>
              <div className="text-[10px]" style={{ color: "var(--text-secondary)" }}>
                2 390 ₽ за год
              </div>
            </button>
          </div>

          <div className="text-[10px] text-center" style={{ color: "var(--text-secondary)" }}>
            На этапе пилота списание не происходит — мы фиксируем интерес и сразу открываем полный доступ.
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 inset-x-0 px-3.5 pb-4 pt-2 z-20 pointer-events-none">
        <div
          className={`p-2 rounded-[26px] pointer-events-auto ${
            dark ? "glass-dock-dark" : "glass-dock-light"
          }`}
        >
          <button
            type="button"
            onClick={() => onAcceptPilotPaywall(plan)}
            className="w-full min-h-[48px] rounded-[18px] text-sm font-extrabold cursor-pointer tap-scale glass-btn-orange"
            style={{
              background: "var(--brand-primary)",
              color: "var(--text-on-brand)",
            }}
          >
            {isMonth ? "Подключить за 249 ₽/мес" : "Подключить за 2 390 ₽/год"}
          </button>
        </div>
      </div>
    </div>
  );
}
