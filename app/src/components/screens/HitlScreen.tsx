"use client";

import React, { useState } from "react";
import { resolveProductVisual } from "@integrations/product-catalog";
import type { RecognizedProduct } from "@integrations/schemas";
import { QUICK_ADD_PRODUCTS } from "@/lib/demo-data";
import { pluralRu } from "@/lib/format-ru";
import { IconBack, IconCheck, IconPlus, IconX } from "../Icons";

interface HitlScreenProps {
  dark: boolean;
  products: RecognizedProduct[];
  removedIds: string[];
  onToggleRemove: (id: string) => void;
  onAddProduct: (product: RecognizedProduct) => void;
  onBackToCamera: () => void;
  onConfirmAndFindRecipes: () => void;
}

export function HitlScreen({
  dark,
  products,
  removedIds,
  onToggleRemove,
  onAddProduct,
  onBackToCamera,
  onConfirmAndFindRecipes,
}: HitlScreenProps) {
  const [shelfFilter, setShelfFilter] = useState<"all" | 1 | 2 | 3>("all");
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customQty, setCustomQty] = useState("");

  const active = products.filter((p) => !removedIds.includes(p.id));
  const removed = products.filter((p) => removedIds.includes(p.id));
  const maxShelf = Math.max(1, ...products.map((p) => p.shelf_index || 1));

  const visible =
    shelfFilter === "all"
      ? active
      : active.filter((p) => (p.shelf_index || 1) === shelfFilter);

  function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    const vis = resolveProductVisual(trimmed);
    onAddProduct({
      id: `custom-${Date.now()}`,
      canonical_name_ru: trimmed.toLowerCase(),
      display_name_ru: trimmed,
      category: vis.category,
      quantity_hint: customQty.trim() || "по вкусу",
      confidence: 1,
      shelf_index: 1,
      urgent_hint: false,
      brand_hint: null,
      visual_key: vis.key,
      visual_url: vis.imageUrl,
    });
    setCustomName("");
    setCustomQty("");
    setAddSheetOpen(false);
  }

  return (
    <div
      className="flex-1 flex flex-col relative overflow-hidden"
      style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}
    >
      {/* Sticky Liquid Glass Subheader */}
      <div
        className={`px-4 pt-3 pb-2.5 space-y-2.5 z-10 ${
          dark ? "glass-header-dark" : "glass-header-light"
        }`}
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToCamera}
            className="inline-flex items-center gap-1 text-xs font-bold cursor-pointer"
            style={{ color: "var(--brand-primary)" }}
          >
            <IconBack size={16} /> Камера
          </button>
          <span
            className="text-xs font-bold px-2.5 py-1 rounded-full tnum"
            style={{ background: "var(--brand-soft)", color: "var(--brand-on-soft)" }}
          >
            {pluralRu(active.length, ["продукт", "продукта", "продуктов"])}
          </span>
        </div>

        <div>
          <h2 className="text-[22px] font-extrabold tracking-tight leading-tight">
            Проверь список
          </h2>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
            Тап по плитке — убрать лишнее · добавь то, что не попало в кадр
          </p>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {(["all", 1, 2, 3] as const)
            .filter((f) => f === "all" || f <= maxShelf)
            .map((f) => {
              const isAct = shelfFilter === f;
              return (
                <button
                  key={String(f)}
                  type="button"
                  onClick={() => setShelfFilter(f)}
                  className="px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer tap-scale shrink-0"
                  style={{
                    background: isAct ? "var(--brand-primary)" : "var(--bg-surface)",
                    color: isAct ? "var(--text-on-brand)" : "var(--text-primary)",
                  }}
                >
                  {f === "all" ? `Все (${active.length})` : `Полка ${f}`}
                </button>
              );
            })}
        </div>
      </div>

      {/* 2-column Yandex-style Tiles */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-2 pb-28 space-y-3">
        {visible.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5">
            {visible.map((p) => {
              const vis = resolveProductVisual(
                p.canonical_name_ru || p.display_name_ru,
                p.category
              );
              const imgUrl = p.visual_url || vis.imageUrl;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onToggleRemove(p.id)}
                  className="p-2.5 rounded-[18px] text-left flex items-center gap-2.5 min-h-[76px] cursor-pointer tap-scale relative"
                  style={{
                    background: "var(--bg-surface)",
                    boxShadow: dark ? "none" : "0 2px 10px rgba(33,32,31,0.04)",
                  }}
                >
                  <div className="w-11 h-11 rounded-[13px] overflow-hidden shrink-0 bg-[#F1ECE6] flex items-center justify-center">
                    <img
                      src={imgUrl}
                      alt={p.display_name_ru}
                      width={44}
                      height={44}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 flex flex-col justify-between gap-1 pr-6">
                    <span className="text-[12.5px] font-bold leading-snug line-clamp-2">
                      {p.display_name_ru}
                    </span>
                    <div className="flex items-center flex-wrap text-[11px] tnum gap-1">
                      <span className="truncate" style={{ color: "var(--text-secondary)" }}>
                        {p.quantity_hint || "есть дома"}
                      </span>
                      {p.urgent_hint && (
                        <span
                          className="px-1.5 py-0.5 rounded-md text-[10px] font-bold"
                          style={{
                            background: "var(--brand-soft)",
                            color: "var(--brand-on-soft)",
                          }}
                        >
                          первым
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 absolute top-2 right-2"
                    style={{ background: "var(--bg-subtle)" }}
                  >
                    <IconX size={10} color="var(--text-secondary)" />
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div
            className="p-5 rounded-[22px] text-center space-y-1.5"
            style={{ background: "var(--bg-surface)" }}
          >
            <div className="text-sm font-bold">Список пока пустой</div>
            <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Добавь 2–3 продукта кнопкой ниже или сними полку ещё раз
            </div>
          </div>
        )}

        {/* Undo Removed Strip */}
        {removed.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              Убрано (нажми, чтобы вернуть):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {removed.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onToggleRemove(p.id)}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 cursor-pointer line-through opacity-80"
                  style={{ background: "var(--bg-subtle)", color: "var(--text-primary)" }}
                >
                  <IconPlus size={12} color="var(--brand-primary)" /> {p.display_name_ru}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setAddSheetOpen(true)}
          className="w-full min-h-[48px] rounded-[18px] inline-flex items-center justify-center gap-2 text-sm font-bold cursor-pointer tap-scale border-2 border-dashed"
          style={{
            borderColor: "var(--brand-primary)",
            color: "var(--brand-primary)",
            background: "var(--brand-soft)",
          }}
        >
          <IconPlus size={16} /> Добавить продукт вручную
        </button>
      </div>

      {/* Liquid Glass Add Sheet */}
      {addSheetOpen && (
        <div
          onClick={() => setAddSheetOpen(false)}
          className="absolute inset-0 bg-black/40 z-30 flex flex-col justify-end p-2.5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`p-4 rounded-[28px] space-y-3 ${
              dark ? "glass-dock-dark" : "glass-dock-light"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold">Добавить продукт</span>
              <button
                type="button"
                onClick={() => setAddSheetOpen(false)}
                className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                style={{ background: "var(--bg-subtle)" }}
              >
                <IconX size={13} />
              </button>
            </div>

            <form onSubmit={handleCustomSubmit} className="flex gap-2">
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Например: сливки или лук"
                className="flex-1 min-w-0 px-3 py-2.5 rounded-2xl text-xs font-semibold outline-none"
                style={{
                  background: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-hairline)",
                }}
              />
              <input
                type="text"
                value={customQty}
                onChange={(e) => setCustomQty(e.target.value)}
                placeholder="200 г"
                className="w-20 px-2.5 py-2.5 rounded-2xl text-xs font-semibold outline-none"
                style={{
                  background: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-hairline)",
                }}
              />
              <button
                type="submit"
                className="px-3.5 py-2.5 rounded-2xl text-xs font-extrabold cursor-pointer tap-scale"
                style={{
                  background: "var(--brand-primary)",
                  color: "var(--text-on-brand)",
                }}
              >
                ОК
              </button>
            </form>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                Часто забывают снять:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ADD_PRODUCTS.map((q) => {
                  const has = active.some(
                    (p) => p.canonical_name_ru === q.canonical_name_ru
                  );
                  const qVis = resolveProductVisual(q.canonical_name_ru, q.category);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        if (!has) {
                          onAddProduct({
                            ...q,
                            category: qVis.category,
                            visual_key: qVis.key,
                            visual_url: qVis.imageUrl,
                          });
                        }
                      }}
                      className="pl-1.5 pr-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer tap-scale"
                      style={{
                        background: has ? "var(--status-good-soft)" : "var(--bg-surface)",
                        color: has ? "var(--status-good)" : "var(--text-primary)",
                      }}
                    >
                      <img
                        src={qVis.imageUrl}
                        alt=""
                        width={20}
                        height={20}
                        className="w-5 h-5 rounded-full object-cover bg-[#F1ECE6] shrink-0"
                      />
                      {q.display_name_ru}
                      {has ? (
                        <IconCheck size={12} color="var(--status-good)" />
                      ) : (
                        <IconPlus size={11} color="var(--brand-primary)" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Liquid Glass CTA Dock */}
      <div className="absolute bottom-0 inset-x-0 px-3.5 pb-4 pt-2 z-20 pointer-events-none">
        <div
          className={`p-2 rounded-[26px] pointer-events-auto ${
            dark ? "glass-dock-dark" : "glass-dock-light"
          }`}
        >
          <button
            type="button"
            disabled={active.length === 0}
            onClick={onConfirmAndFindRecipes}
            className="w-full min-h-[50px] rounded-[20px] text-[15px] font-extrabold cursor-pointer tap-scale glass-btn-orange disabled:opacity-45"
            style={{
              background: "var(--brand-primary)",
              color: "var(--text-on-brand)",
            }}
          >
            Найти рецепты ({active.length}) →
          </button>
        </div>
      </div>
    </div>
  );
}
