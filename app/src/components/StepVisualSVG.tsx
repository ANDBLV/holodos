import React from "react";
import { resolveProductVisual } from "@integrations/product-catalog";
import type {
  CookingStepVisual,
  RecipeIngredient,
  StepActionId,
  StepFoodFormId,
  StepVesselId,
  VisualSceneId,
} from "@integrations/schemas";

interface StepVisualCardProps {
  visual: CookingStepVisual;
  dark: boolean;
  large?: boolean;
  recipeIngredients?: RecipeIngredient[];
}

function fallbackComposite(visual: CookingStepVisual): {
  vessel: StepVesselId;
  action: StepActionId;
  form: StepFoodFormId;
  usesOven: boolean;
} {
  const vStr = (visual.vessel || "").toLowerCase();
  const tStr = (visual.tool || "").toLowerCase();
  const usesOven =
    Boolean(visual.uses_oven) || /духовк|форм.*запек|противен/.test(vStr);

  const sceneDefaults: Record<
    VisualSceneId,
    { vessel: StepVesselId; action: StepActionId; form: StepFoodFormId }
  > = {
    mash_bowl: { vessel: "bowl", action: "mash_knead", form: "pieces" },
    whisk_bowl: { vessel: "bowl", action: "whisk", form: "liquid" },
    chop_board: { vessel: "board", action: "chop", form: "pieces" },
    shape_hands: { vessel: "board", action: "shape", form: "patties" },
    fry_flip: { vessel: "pan", action: "fry_flip", form: "patties" },
    fry_pour: { vessel: "pan", action: "spread", form: "liquid" },
    fry_stir: { vessel: "pan", action: "fry_stir", form: "pieces" },
    lid_simmer: { vessel: "pan", action: "simmer_lid", form: "pieces" },
    boil_pot: { vessel: "pot", action: "boil", form: "grains" },
    simmer_pot: { vessel: "pot", action: "simmer_lid", form: "liquid" },
    poach_egg: { vessel: "pot", action: "boil", form: "whole" },
    serve_plate: { vessel: "plate", action: "serve", form: "pieces" },
    serve_bowl: { vessel: "bowl", action: "serve", form: "liquid" },
    bake_oven: { vessel: "oven_dish", action: "bake", form: "pieces" },
    grate_cheese: { vessel: "grater", action: "grate", form: "shredded" },
    drain_colander: { vessel: "colander", action: "drain_rinse", form: "grains" },
    toss_salad: { vessel: "bowl", action: "assemble", form: "herbs" },
    spread_toast: { vessel: "plate", action: "spread", form: "patties" },
    assemble_dish: { vessel: "plate", action: "assemble", form: "pieces" },
  };

  const base = sceneDefaults[visual.scene] ?? {
    vessel: "pan" as StepVesselId,
    action: "fry_stir" as StepActionId,
    form: "pieces" as StepFoodFormId,
  };

  let vessel = visual.vessel_id ?? base.vessel;
  if (usesOven) vessel = "oven_dish";
  else if (/кастрюл|казан/.test(vStr) && !visual.vessel_id) vessel = "pot";
  else if (/терк/.test(vStr) || /терк/.test(tStr)) vessel = "grater";
  else if (/дуршлаг/.test(vStr) || /дуршлаг/.test(tStr)) vessel = "colander";

  const action =
    visual.action_id ??
    (usesOven ? "bake" : vessel === "grater" ? "grate" : base.action);
  const form = visual.food_form ?? base.form;

  return { vessel, action, form, usesOven };
}

/**
 * Approved DEC-009 v2 Composite 2.5D Sculptural Ceramic Step Graphic.
 * Orthogonal layers:
 *   1) Vessel / Environment (9 types: pan, board, pot, plate, bowl, oven_dish, grater, colander, toaster)
 *   2) Abstract Food Form (8 neutral textures: pieces, slices, shredded, liquid, patties, grains, herbs, whole)
 *   3) Tool / Action gesture (14 techniques)
 *   4) Thermal cue (3-level flame or oven heat bars)
 * Zero hardcoded syrniki/1.5cm, zero vessel conflicts, 0 RUB runtime AI cost.
 */
export function StepVisualSVG({
  visual,
  dark,
  large = false,
}: {
  visual: CookingStepVisual;
  dark: boolean;
  large?: boolean;
}) {
  const { vessel, action, form, usesOven } = fallbackComposite(visual);
  const h = large ? 116 : 92;
  const stroke = dark ? "#EAE6DF" : "#21201F";
  const orange = dark ? "#FF6B2B" : "#E84C10";
  const orangeSoft = dark ? "rgba(255,107,43,0.24)" : "rgba(232,76,16,0.16)";
  const foodWarm = dark ? "#4A3A2E" : "#F3DEC3";
  const foodGreen = dark ? "#32D774" : "#188647";
  const cer = dark ? "#36322E" : "#FFFFFF";
  const rim = dark ? "#4A443F" : "#DFD9CF";
  const sceneBg = dark ? "#25221F" : "#F3EFE9";
  const sw = 2.1;

  // --- LAYER 2: ABSTRACT FOOD FORM AT GIVEN ANCHOR (cx, cy) ---
  function renderFoodForm(cx: number, cy: number, scale = 1) {
    return (
      <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
        {form === "pieces" && (
          <>
            <rect x="-28" y="-11" width="15" height="11" rx="3.5" fill={foodWarm} stroke={stroke} strokeWidth="1.8" />
            <rect x="-8" y="-14" width="16" height="12" rx="3.5" fill={orangeSoft} stroke={orange} strokeWidth="1.9" />
            <rect x="13" y="-10" width="14" height="10" rx="3.5" fill={foodWarm} stroke={stroke} strokeWidth="1.8" />
          </>
        )}
        {form === "slices" && (
          <>
            <ellipse cx="-20" cy="-6" rx="11" ry="6" fill={orangeSoft} stroke={orange} strokeWidth="1.9" />
            <ellipse cx="0" cy="-8" rx="11" ry="6" fill={foodWarm} stroke={stroke} strokeWidth="1.8" />
            <ellipse cx="20" cy="-6" rx="11" ry="6" fill={orangeSoft} stroke={orange} strokeWidth="1.9" />
          </>
        )}
        {form === "shredded" && (
          <>
            <path d="M-24 -4 L-16 -12 M-14 -3 L-6 -11 M-4 -4 L4 -12 M6 -3 L14 -11 M16 -4 L24 -11" stroke={orange} strokeWidth="2.3" strokeLinecap="round" />
            <path d="M-19 -2 L-11 -9 M-8 -2 L0 -9 M3 -2 L11 -9 M13 -2 L21 -8" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" opacity="0.65" />
          </>
        )}
        {form === "liquid" && (
          <>
            <path d="M-32 -5 Q-16 -12 0 -5 Q16 2 32 -5" fill="none" stroke={orange} strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="-14" cy="-12" r="3" fill={orange} opacity="0.7" />
            <circle cx="12" cy="-11" r="2.2" fill={orange} opacity="0.5" />
          </>
        )}
        {form === "patties" && (
          <>
            <rect x="-32" y="-12" width="28" height="11" rx="5.5" fill={foodWarm} stroke={stroke} strokeWidth="1.9" />
            <rect x="4" y="-12" width="28" height="11" rx="5.5" fill={orangeSoft} stroke={orange} strokeWidth="2" />
          </>
        )}
        {form === "grains" && (
          <>
            {[-24, -14, -4, 6, 16, 25, -19, -9, 1, 11, 21].map((gx, idx) => (
              <ellipse
                key={idx}
                cx={gx}
                cy={idx >= 6 ? -11 : -5}
                rx="4.2"
                ry="2.5"
                fill={idx % 3 === 0 ? orange : foodWarm}
                stroke={stroke}
                strokeWidth="1.2"
              />
            ))}
          </>
        )}
        {form === "herbs" && (
          <>
            <path d="M-20 -4 C-24 -14 -12 -18 -6 -8 C-2 -17 10 -16 8 -6 C16 -15 26 -10 20 -3 Z" fill={foodGreen} fillOpacity="0.22" stroke={foodGreen} strokeWidth="1.9" strokeLinejoin="round" />
            <path d="M-14 -4 L-8 -11 M0 -3 L4 -12 M12 -4 L16 -10" stroke={foodGreen} strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
        {form === "whole" && (
          <>
            <ellipse cx="-12" cy="-8" rx="14" ry="8.5" fill={foodWarm} stroke={stroke} strokeWidth="1.9" />
            <ellipse cx="14" cy="-7" rx="11" ry="7" fill={orangeSoft} stroke={orange} strokeWidth="1.9" />
          </>
        )}
      </g>
    );
  }

  // --- LAYER 4: THERMAL CUE ---
  const heatBar =
    visual.heat_level > 0 && !usesOven && vessel !== "oven_dish" ? (
      <g transform={`translate(106, ${h - 12})`}>
        {[1, 2, 3].map((lvl) => {
          const on = lvl <= visual.heat_level;
          return (
            <rect
              key={lvl}
              x={(lvl - 1) * 24}
              y={0}
              width={18}
              height={5}
              rx={2.5}
              fill={on ? orange : rim}
              opacity={on ? 1 : 0.55}
            />
          );
        })}
      </g>
    ) : null;

  // --- LAYER 1 + 2 + 3 COMPOSITE RENDER ---
  return (
    <svg
      viewBox={`0 0 280 ${h}`}
      className="w-full block"
      style={{ height: h }}
      aria-hidden="true"
    >
      {/* 1. OVEN / BAKING DISH */}
      {vessel === "oven_dish" && (
        <>
          <rect x="64" y="14" width="152" height="66" rx="14" fill={cer} stroke={stroke} strokeWidth={sw} />
          <rect x="76" y="25" width="128" height="44" rx="8" fill={sceneBg} stroke={rim} strokeWidth="1.6" />
          {/* Top & bottom oven heating elements */}
          {action === "bake" || usesOven ? (
            <>
              <path d="M88 30 Q98 26 108 30 T128 30 T148 30 T168 30 T192 30" fill="none" stroke={orange} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M88 64 Q98 60 108 64 T128 64 T148 64 T168 64 T192 64" fill="none" stroke={orange} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            </>
          ) : null}
          {/* Ceramic baking dish inside */}
          <path d="M96 46 H184 L178 60 H102 Z" fill={cer} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M89 47 H96 M184 47 H191" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          {renderFoodForm(140, 48, 0.85)}
          {/* Oven knob indicators */}
          <circle cx="80" cy="19.5" r="2.2" fill={orange} />
          <circle cx="90" cy="19.5" r="2.2" fill={orange} opacity="0.5" />
          <text x="196" y="21.5" textAnchor="end" fill={orange} fontSize="8.5" fontWeight="800" className="f-mono">
            {action === "bake" || usesOven ? "180°C" : "форма"}
          </text>
        </>
      )}

      {/* 2. FRYING PAN */}
      {vessel === "pan" && (
        <>
          <path d="M74 52 H186 C186 65 176 71 160 71 H100 C84 71 74 65 74 52 Z" fill={cer} stroke={stroke} strokeWidth={sw} />
          <rect x="186" y="53" width="42" height="8" rx="4" fill={stroke} />
          {renderFoodForm(130, 52, 1)}

          {action === "simmer_lid" && (
            <>
              <path d="M76 49 C79 27 103 19 130 19 C157 19 181 27 184 49 Z" fill={orange} fillOpacity="0.14" stroke={stroke} strokeWidth={sw} />
              <circle cx="130" cy="14" r="4.5" fill={orange} />
              <path d="M98 38 C103 29 114 25 124 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.72" />
            </>
          )}

          {action === "fry_flip" && (
            <>
              <path d="M104 33 C114 15 146 15 156 31" fill="none" stroke={orange} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M150 28 L157 32 L158 24" fill="none" stroke={orange} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </>
          )}

          {(action === "fry_stir" || action === "assemble") && (
            <>
              <g transform="translate(154, 14) rotate(26)">
                <path d="M0 0 V24" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
                <rect x="-6" y="22" width="12" height="12" rx="3" fill={cer} stroke={stroke} strokeWidth="1.9" />
              </g>
              <path d="M98 31 Q114 23 130 31 Q142 37 150 31" fill="none" stroke={orange} strokeWidth="2" strokeDasharray="3.5 3.5" strokeLinecap="round" />
            </>
          )}

          {action === "spread" && (
            <path d="M112 16 L120 33 M130 12 L132 32 M148 16 L142 33" stroke={orange} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 4" />
          )}

          {action === "serve" && (
            <path d="M104 28 Q107 20 104 14 M130 24 Q133 16 130 10 M156 28 Q159 20 156 14" fill="none" stroke={orange} strokeWidth="1.9" strokeLinecap="round" opacity="0.75" />
          )}

          {heatBar}
        </>
      )}

      {/* 3. POT / SAUCEPAN */}
      {vessel === "pot" && (
        <>
          <rect x="92" y="30" width="96" height="43" rx="10" fill={cer} stroke={stroke} strokeWidth={sw} />
          <path d="M80 40 H92 M188 40 H200" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
          <path d="M98 46 Q118 41 140 46 Q162 51 182 46" fill="none" stroke={orange} strokeWidth="2.1" strokeLinecap="round" />
          {renderFoodForm(140, 62, 0.8)}

          {action === "simmer_lid" ? (
            <>
              <path d="M90 30 H190" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
              <path d="M128 24 H152" stroke={orange} strokeWidth="3" strokeLinecap="round" />
              <path d="M108 18 Q110 12 108 8 M172 18 Q174 12 172 8" fill="none" stroke={orange} strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
            </>
          ) : action === "serve" ? (
            <g transform="translate(158, 10) rotate(22)">
              <path d="M0 0 V30" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
              <path d="M-8 30 A8 7 0 0 0 8 30 Z" fill={orangeSoft} stroke={orange} strokeWidth="1.9" />
            </g>
          ) : (
            <>
              <circle cx="122" cy="36" r="2.6" fill={orange} opacity="0.75" />
              <circle cx="140" cy="32" r="3.2" fill={orange} />
              <circle cx="158" cy="37" r="2.3" fill={orange} opacity="0.65" />
              <path d="M114 22 Q117 15 114 10 M140 19 Q143 12 140 7 M166 22 Q169 15 166 10" fill="none" stroke={orange} strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
            </>
          )}
          {heatBar}
        </>
      )}

      {/* 4. CUTTING BOARD */}
      {vessel === "board" && (
        <>
          <rect x="64" y="56" width="152" height="17" rx="6" fill={cer} stroke={stroke} strokeWidth={sw} />
          <circle cx="201" cy="64.5" r="3" fill={orange} />
          {renderFoodForm(124, 55, 1)}

          {action === "shape" ? (
            <>
              <path d="M174 28 C184 22 194 26 196 36 C198 44 190 50 180 48" fill="none" stroke={orange} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M140 16 C140 16 146 23 146 27 A6 6 0 1 1 134 27 C134 23 140 16 140 16 Z" fill={orangeSoft} stroke={orange} strokeWidth="1.8" />
            </>
          ) : (
            <>
              <path d="M124 14 V46" stroke={stroke} strokeWidth="1.6" strokeDasharray="3 3" />
              <path d="M146 18 L182 38 L158 46 Z" fill={cer} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
              <path d="M180 37 L200 48" stroke={stroke} strokeWidth="4.4" strokeLinecap="round" />
            </>
          )}
        </>
      )}

      {/* 5. BOWL / SALAD BOWL */}
      {vessel === "bowl" && (
        <>
          <ellipse cx="140" cy="78" rx="52" ry="7" fill={stroke} opacity="0.08" />
          <path d="M88 45 H192 C192 68 170 79 140 79 C110 79 88 68 88 45 Z" fill={cer} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <ellipse cx="140" cy="45" rx="52" ry="7.5" fill={sceneBg} stroke={stroke} strokeWidth={sw} />
          {renderFoodForm(136, 47, 0.92)}

          {action === "whisk" && (
            <g transform="translate(154, 10) rotate(18)">
              <rect x="-3" y="0" width="6" height="16" rx="3" fill={stroke} />
              <ellipse cx="0" cy="29" rx="9" ry="12" fill="none" stroke={stroke} strokeWidth="1.9" />
              <ellipse cx="0" cy="29" rx="4" ry="12" fill="none" stroke={orange} strokeWidth="1.8" />
            </g>
          )}

          {action === "mash_knead" && (
            <>
              <g transform="translate(158, 12) rotate(24)">
                <path d="M0 0 V27" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
                <path d="M-6 23 V34 C-6 38 6 38 6 34 V23 M0 23 V36" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
              </g>
              <path d="M110 22 C120 15 133 15 141 21" fill="none" stroke={orange} strokeWidth="2" strokeDasharray="3 3" strokeLinecap="round" />
            </>
          )}

          {(action === "assemble" || action === "serve" || action === "spread") && (
            <>
              <g transform="translate(162, 12) rotate(26)">
                <path d="M0 0 V28" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
                <ellipse cx="0" cy="31" rx="5.5" ry="7.5" fill={orangeSoft} stroke={orange} strokeWidth="1.8" />
              </g>
              <path d="M108 24 Q124 15 142 22" fill="none" stroke={orange} strokeWidth="2" strokeLinecap="round" strokeDasharray="3 3" />
            </>
          )}
        </>
      )}

      {/* 6. SERVING PLATE */}
      {vessel === "plate" && (
        <>
          <ellipse cx="140" cy="76" rx="64" ry="7.5" fill={stroke} opacity="0.08" />
          <ellipse cx="140" cy="60" rx="68" ry="14" fill={cer} stroke={stroke} strokeWidth={sw} />
          <ellipse cx="140" cy="59" rx="46" ry="8" fill="none" stroke={rim} strokeWidth="1.5" />
          {renderFoodForm(140, 56, 1.05)}

          {action === "spread" ? (
            <g transform="translate(166, 14) rotate(28)">
              <path d="M0 0 V24" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
              <path d="M-4 22 L4 22 L2 36 L-2 36 Z" fill={orangeSoft} stroke={orange} strokeWidth="1.8" />
            </g>
          ) : (
            <path d="M110 28 Q113 19 110 12 M140 24 Q143 15 140 8 M170 28 Q173 19 170 12" fill="none" stroke={orange} strokeWidth="1.8" strokeLinecap="round" opacity="0.72" />
          )}
        </>
      )}

      {/* 7. GRATER */}
      {vessel === "grater" && (
        <>
          <rect x="68" y="66" width="144" height="10" rx="5" fill={cer} stroke={stroke} strokeWidth={sw} />
          {/* Box grater */}
          <path d="M126 16 H154 L164 66 H116 Z" fill={cer} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M132 16 C132 10 148 10 148 16" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          {/* Grater holes */}
          {[28, 38, 48].map((gy) =>
            [131, 140, 149].map((gx) => (
              <circle key={`${gx}-${gy}`} cx={gx} cy={gy} r="1.8" fill={stroke} opacity="0.55" />
            ))
          )}
          {/* Downward grating arrow */}
          <path d="M100 24 V50 M95 44 L100 51 L105 44" fill="none" stroke={orange} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Pile of shredded food */}
          {renderFoodForm(176, 65, 0.85)}
        </>
      )}

      {/* 8. COLANDER (DRAIN / RINSE) */}
      {vessel === "colander" && (
        <>
          <path d="M88 34 H192 C192 56 170 67 140 67 C110 67 88 56 88 34 Z" fill={cer} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M76 34 H88 M192 34 H204" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
          {renderFoodForm(140, 36, 0.9)}
          {/* Holes + water drops */}
          {[116, 128, 140, 152, 164].map((hx) => (
            <circle key={hx} cx={hx} cy="54" r="1.8" fill={stroke} opacity="0.45" />
          ))}
          <path d="M122 71 V78 M140 72 V81 M158 71 V78" stroke={orange} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="2 3" />
        </>
      )}

      {/* 9. TOASTER / GRILL */}
      {vessel === "toaster" && (
        <>
          <rect x="96" y="34" width="88" height="40" rx="12" fill={cer} stroke={stroke} strokeWidth={sw} />
          <rect x="108" y="20" width="64" height="16" rx="6" fill={foodWarm} stroke={orange} strokeWidth="2.1" />
          <rect x="184" y="48" width="10" height="5" rx="2.5" fill={orange} />
          <path d="M124 14 Q126 9 124 6 M156 14 Q158 9 156 6" fill="none" stroke={orange} strokeWidth="1.8" strokeLinecap="round" />
          {heatBar}
        </>
      )}
    </svg>
  );
}

export function StepVisualCard({
  visual,
  dark,
  large = false,
  recipeIngredients,
}: StepVisualCardProps) {
  const sceneBg = dark ? "#25221F" : "#F3EFE9";
  const stepProducts = (visual.step_ingredients ?? []).slice(0, 4).map((rawName) => {
    const normRaw = rawName.toLowerCase().replace(/ё/g, "е").trim();
    const matched = recipeIngredients?.find((ing) => {
      const c = ing.canonical_name_ru.toLowerCase().replace(/ё/g, "е").trim();
      const n = ing.name.toLowerCase().replace(/ё/g, "е").trim();
      return normRaw === c || normRaw === n || n.includes(normRaw) || normRaw.includes(c);
    });
    const resolved = resolveProductVisual(rawName, matched?.category);
    return {
      label: rawName,
      key: matched?.visual_key || resolved.key,
      imageUrl: matched?.visual_url || resolved.imageUrl,
    };
  });

  return (
    <div
      className="rounded-[18px] overflow-hidden border"
      style={{ background: sceneBg, borderColor: "var(--border-hairline)" }}
    >
      {/* Concrete products strip for THIS step (Layer 1 -> Layer 3 bridge) */}
      {stepProducts.length > 0 && (
        <div
          className="px-2.5 py-2 flex flex-wrap items-center gap-1.5 border-b"
          style={{
            borderColor: "var(--border-hairline)",
            background: dark ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.62)",
          }}
        >
          {stepProducts.map((item, idx) => (
            <span
              key={`${item.key}-${idx}`}
              className="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full text-[11px] font-bold"
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
                boxShadow: dark ? "none" : "0 1px 3px rgba(33,32,31,0.06)",
              }}
            >
              <img
                src={item.imageUrl}
                alt={item.label}
                width={20}
                height={20}
                className="w-5 h-5 rounded-full object-cover bg-[#F1ECE6] shrink-0"
              />
              <span className="truncate max-w-[110px]">{item.label}</span>
            </span>
          ))}
        </div>
      )}

      <div className="px-2 pt-1.5 pb-1">
        <StepVisualSVG visual={visual} dark={dark} large={large} />
      </div>

      <div
        className="px-3 py-2 flex flex-wrap items-center justify-between gap-1.5 border-t text-[11px]"
        style={{
          borderColor: "var(--border-hairline)",
          background: dark ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.68)",
        }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="px-2 py-0.5 rounded-full font-bold"
            style={{ background: "var(--bg-surface)", color: "var(--text-primary)" }}
          >
            {visual.vessel}
          </span>
          <span
            className="px-2 py-0.5 rounded-full font-bold"
            style={{ background: "var(--bg-surface)", color: "var(--text-primary)" }}
          >
            {visual.tool}
          </span>
        </div>
        <span className="font-bold" style={{ color: "var(--brand-on-soft)" }}>
          {visual.readiness_cue}
        </span>
      </div>
    </div>
  );
}
