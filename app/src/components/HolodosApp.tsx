"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type {
  AllergenId,
  CompressedImage,
  ExperimentFlags,
  GeneratedRecipe,
  RecognitionResult,
  RecognizedProduct,
  RecipeGenerationResult,
} from "@integrations/schemas";
import { detectAllergenViolation } from "@integrations/validator";
import { compressToFridgePhoto } from "@/lib/compress-image";
import { INITIAL_STARTER_RECIPES } from "@/lib/demo-data";
import {
  createSessionId,
  getOrCreateUserId,
  getParticipantCode,
  resolveExperimentFlags,
  saveExperimentFlags,
  trackEvent,
} from "@/lib/telemetry";
import { AnimatedFridgeScreen } from "./AnimatedFridge";
import { CameraCapture } from "./CameraCapture";
import { HitlScreen } from "./screens/HitlScreen";
import { ProfileScreen, type ScanHistoryItem } from "./screens/ProfileScreen";
import { RecipeDetailScreen } from "./screens/RecipeDetailScreen";
import { RecipesScreen } from "./screens/RecipesScreen";
import { ServiceScreens, type ServiceStateKind } from "./screens/ServiceScreens";
import { StartScreen } from "./screens/StartScreen";

type AppScreen =
  | "start"
  | "camera"
  | "loading"
  | "hitl"
  | "recipes"
  | "detail"
  | "profile"
  | "service";

const PROFILE_STORAGE_KEY = "holodos_profile_state_v1";
const ENFORCE_FREE_SCAN_LIMIT = false; // Безлимитные тестовые прогоны (лимит 3 сканов включается флагом)

interface PersistedProfile {
  dark: boolean;
  isPremium: boolean;
  scansUsed: number;
  allergens: AllergenId[];
  portions: number;
  tastePrefs: string[];
  favorites: GeneratedRecipe[];
  shoppingItems: Array<{ key: string; name: string }>;
  scanHistory: ScanHistoryItem[];
}

const DEFAULT_PROFILE: PersistedProfile = {
  dark: false,
  isPremium: false,
  scansUsed: 0,
  allergens: [],
  portions: 1,
  tastePrefs: ["fast"],
  favorites: [],
  shoppingItems: [],
  scanHistory: [],
};

export function HolodosApp() {
  const [screen, setScreen] = useState<AppScreen>("start");
  const [serviceKind, setServiceKind] = useState<ServiceStateKind>("allergens");
  const [loadingMode, setLoadingMode] = useState<"recognizing" | "generating">("recognizing");

  const [userId, setUserId] = useState("usr_init");
  const [participantCode, setParticipantCode] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState("ses_init");
  const [flags, setFlags] = useState<ExperimentFlags>({
    recipe_mode: "ru_structured",
    show_coverage_indicator: true,
    capture_mode: "multi_shelf",
    recipes_shown_count: 5,
  });

  const [profile, setProfile] = useState<PersistedProfile>(DEFAULT_PROFILE);
  const [photos, setPhotos] = useState<CompressedImage[]>([]);
  const [products, setProducts] = useState<RecognizedProduct[]>([]);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [recipes, setRecipes] = useState<GeneratedRecipe[]>(INITIAL_STARTER_RECIPES);
  const [selectedRecipe, setSelectedRecipe] = useState<{
    recipe: GeneratedRecipe;
    rank: number;
    tab: "ingredients" | "steps";
    origin: "scan_results" | "start" | "profile";
  } | null>(null);

  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [retryAction, setRetryAction] = useState<"recognize" | "recipes">("recognize");
  const [toast, setToast] = useState<string | null>(null);

  // Timing refs for VKRS telemetry (docs/HYPOTHESES.md)
  const cameraOpenedAtRef = useRef<number>(0);
  const hitlOpenedAtRef = useRef<number>(0);
  const recipesShownAtRef = useRef<number>(0);
  const addedInHitlRef = useRef<number>(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const emit = useCallback(
    (
      eventName: Parameters<typeof trackEvent>[0],
      props: Record<string, unknown> = {},
      overrideSessionId?: string
    ) => {
      trackEvent(
        eventName,
        {
          userId,
          participantCode,
          sessionId: overrideSessionId ?? sessionId,
          experimentFlags: flags,
        },
        props
      );
    },
    [userId, participantCode, sessionId, flags]
  );

  // Hydrate identity, A/B flags, and saved profile once on mount
  useEffect(() => {
    const uid = getOrCreateUserId();
    const pid = getParticipantCode();
    const sid = createSessionId();
    const resolvedFlags = resolveExperimentFlags();

    setUserId(uid);
    setParticipantCode(pid);
    setSessionId(sid);
    setFlags(resolvedFlags);

    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        setProfile({ ...DEFAULT_PROFILE, ...(JSON.parse(saved) as Partial<PersistedProfile>) });
      }
    } catch {
      // ignore corrupted storage
    }

    const params = new URLSearchParams(window.location.search);
    const utm = params.get("utm_source") || params.get("utm_campaign") || undefined;
    trackEvent(
      utm ? "demo_opened" : "app_opened",
      {
        userId: uid,
        participantCode: pid,
        sessionId: sid,
        experimentFlags: resolvedFlags,
      },
      { utm }
    );
  }, []);

  // Persist profile changes and sync dark class on documentElement
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", profile.dark);
    }
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore quota errors
    }
  }, [profile]);

  function updateProfile(patch: Partial<PersistedProfile>) {
    setProfile((prev) => ({ ...prev, ...patch }));
  }

  function updateFlags(patch: Partial<ExperimentFlags>) {
    setFlags((prev) => {
      const next = { ...prev, ...patch };
      saveExperimentFlags(next);
      return next;
    });
  }

  function startCameraFlow() {
    if (ENFORCE_FREE_SCAN_LIMIT && !profile.isPremium && profile.scansUsed >= 3) {
      setServiceKind("paywall");
      setScreen("service");
      emit("paywall_shown", { scans_used: profile.scansUsed });
      return;
    }

    const freshSession = createSessionId();
    setSessionId(freshSession);
    setPhotos([]);
    cameraOpenedAtRef.current = Date.now();
    recipesShownAtRef.current = 0;
    setScreen("camera");
    emit("camera_opened", { capture_mode: flags.capture_mode }, freshSession);
  }

  async function runRecognition(
    targetPhotos: CompressedImage[],
    overrideSessionId?: string
  ) {
    if (targetPhotos.length === 0) return;

    const activeSessionId = overrideSessionId ?? sessionId;
    setLoadingMode("recognizing");
    setScreen("loading");
    setErrorDetail(null);
    setRetryAction("recognize");
    emit("recognition_started", { photos_count: targetPhotos.length }, activeSessionId);

    try {
      const res = await fetch("/api/recognize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images: targetPhotos,
          sessionId: activeSessionId,
          userId,
          participantCode,
          experimentFlags: flags,
        }),
      });

      const data = (await res.json()) as RecognitionResult & { error?: string };
      if (!res.ok || data.error) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      const prodFallbacks = data.items
        .filter((it) => (it.visual_key || "").startsWith("cat_"))
        .map((it) => ({
          name: it.canonical_name_ru,
          category: it.category,
          key: it.visual_key ?? "cat_grocery",
        }));

      emit(
        "recognition_completed",
        {
          provider: data.meta.provider,
          model: data.meta.model,
          latency_ms: data.meta.latency_ms,
          items_count: data.items.length,
          cost_rub: data.meta.estimated_cost_rub,
          status: data.items.length > 0 ? "ok" : "empty",
          product_visual_exact_count: data.items.length - prodFallbacks.length,
          product_visual_fallback_count: prodFallbacks.length,
          product_visual_fallbacks: prodFallbacks.slice(0, 10),
        },
        activeSessionId
      );

      if (data.items.length === 0) {
        setErrorDetail(data.quality_warning);
        setServiceKind("empty-scan");
        setScreen("service");
        return;
      }

      setProducts(data.items);
      setRemovedIds([]);
      addedInHitlRef.current = 0;
      hitlOpenedAtRef.current = Date.now();

      const preview = data.items
        .slice(0, 4)
        .map((i) => i.display_name_ru)
        .join(", ");
      const timeLabel = new Intl.DateTimeFormat("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date());

      updateProfile({
        scanHistory: [
          {
            id: activeSessionId,
            when: `Сегодня, ${timeLabel}`,
            itemsCount: data.items.length,
            preview,
          },
          ...profile.scanHistory,
        ].slice(0, 10),
      });

      setScreen("hitl");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Сбой сети";
      setErrorDetail(msg);
      emit(
        "error_occurred",
        { stage: "recognize", error_code: msg, fallback_used: false },
        activeSessionId
      );
      setServiceKind("network-error");
      setScreen("service");
    }
  }

  async function handleDirectGalleryUpload(files: File[]) {
    if (ENFORCE_FREE_SCAN_LIMIT && !profile.isPremium && profile.scansUsed >= 3) {
      setServiceKind("paywall");
      setScreen("service");
      emit("paywall_shown", { scans_used: profile.scansUsed });
      return;
    }

    const freshSession = createSessionId();
    setSessionId(freshSession);
    cameraOpenedAtRef.current = Date.now();
    recipesShownAtRef.current = 0;

    const max = flags.capture_mode === "single_frame" ? 1 : 3;
    const compressed: CompressedImage[] = [];

    for (let i = 0; i < Math.min(files.length, max); i++) {
      const { photo, originalKb } = await compressToFridgePhoto(files[i], i + 1);
      compressed.push(photo);
      emit(
        "photo_captured",
        {
          photo_index: i + 1,
          original_kb: originalKb,
          compressed_kb: photo.sizeKb,
          source: "gallery",
        },
        freshSession
      );
    }

    setPhotos(compressed);
    await runRecognition(compressed, freshSession);
  }

  async function runRecipeGeneration() {
    const active = products.filter((p) => !removedIds.includes(p.id));
    if (active.length === 0) return;

    const editDurationMs = hitlOpenedAtRef.current
      ? Date.now() - hitlOpenedAtRef.current
      : 0;

    emit("ingredient_list_edited", {
      added_count: addedInHitlRef.current,
      removed_count: removedIds.length,
      final_count: active.length,
      edit_duration_ms: editDurationMs,
    });

    setLoadingMode("generating");
    setScreen("loading");
    setRetryAction("recipes");
    emit("recipes_requested", {
      ingredients_count: active.length,
      allergens: profile.allergens,
      recipe_mode: flags.recipe_mode,
    });

    try {
      const res = await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ingredients: active.map((p) => ({
            id: p.id,
            canonical_name_ru: p.canonical_name_ru,
            display_name_ru: p.display_name_ru,
            category: p.category,
            quantity_hint: p.quantity_hint,
            shelf_index: p.shelf_index,
            urgent_hint: p.urgent_hint,
            visual_key: p.visual_key,
            visual_url: p.visual_url,
          })),
          restrictions: {
            allergens: profile.allergens,
            portions: profile.portions,
            tastePrefs: profile.tastePrefs,
          },
          sessionId,
          userId,
          participantCode,
          experimentFlags: flags,
        }),
      });

      const data = (await res.json()) as RecipeGenerationResult & { error?: string };
      if (!res.ok || data.error || !data.recipes?.length) {
        throw new Error(data.error || "Не удалось подобрать рецепты");
      }

      setRecipes(data.recipes);
      recipesShownAtRef.current = Date.now();
      updateProfile({ scansUsed: profile.scansUsed + 1 });

      const shown = data.recipes.slice(0, flags.recipes_shown_count);
      const dishFallbacks = shown
        .filter((r) => r.image_match_type === "fallback")
        .map((r) => ({
          title: r.title,
          category: r.dish_category,
          key: r.image_key,
        }));

      emit("recipes_shown", {
        source: data.source,
        provider: data.meta.provider,
        model: data.meta.model,
        latency_ms: data.meta.latency_ms,
        cost_rub: data.meta.estimated_cost_rub,
        cache_hit: data.meta.cache_hit,
        shown_count: shown.length,
        recipe_ids: shown.map((r) => r.id),
        coverage_ratios: shown.map((r) => r.coverage_ratio),
        image_keys: shown.map((r) => r.image_key),
        image_match_types: shown.map((r) => r.image_match_type ?? "archetype"),
        dish_fallback_count: dishFallbacks.length,
        dish_fallbacks: dishFallbacks,
      });

      setScreen("recipes");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Сбой подбора рецептов";
      setErrorDetail(msg);
      emit("error_occurred", { stage: "recipes", error_code: msg, fallback_used: false });
      setServiceKind("network-error");
      setScreen("service");
    }
  }

  function isStarterDemoInteraction(
    recipe: GeneratedRecipe,
    origin: "scan_results" | "start" | "profile"
  ): boolean {
    return (
      recipe.id.startsWith("starter-") ||
      origin !== "scan_results" ||
      recipesShownAtRef.current === 0
    );
  }

  function handleOpenRecipe(
    recipe: GeneratedRecipe,
    rank: number,
    tab: "ingredients" | "steps",
    origin: "scan_results" | "start" | "profile" = "scan_results"
  ) {
    const isDemo = isStarterDemoInteraction(recipe, origin);
    setSelectedRecipe({ recipe, rank, tab, origin });
    setScreen("detail");
    emit("recipe_opened", {
      recipe_id: recipe.id,
      rank_position: rank,
      origin,
      is_starter_demo: isDemo,
    });
    if (tab === "steps") {
      emit("cook_started_clicked", {
        recipe_id: recipe.id,
        rank_position: rank,
        origin,
        is_starter_demo: isDemo,
        time_from_camera_ms:
          !isDemo && cameraOpenedAtRef.current
            ? Date.now() - cameraOpenedAtRef.current
            : null,
        time_from_shown_ms:
          !isDemo && recipesShownAtRef.current
            ? Date.now() - recipesShownAtRef.current
            : null,
      });
    }
  }

  function handleToggleFavorite(recipe: GeneratedRecipe) {
    const exists = profile.favorites.some((f) => f.id === recipe.id);
    updateProfile({
      favorites: exists
        ? profile.favorites.filter((f) => f.id !== recipe.id)
        : [recipe, ...profile.favorites],
    });
    showToast(exists ? "Убрано из избранного" : "Сохранено в избранное");
  }

  function handleToggleShopItem(key: string, name: string) {
    const exists = profile.shoppingItems.some((s) => s.key === key);
    updateProfile({
      shoppingItems: exists
        ? profile.shoppingItems.filter((s) => s.key !== key)
        : [...profile.shoppingItems, { key, name }],
    });
    showToast(exists ? "Убрано из списка покупок" : "Добавлено в список покупок");
  }

  function handleToggleAllergen(id: AllergenId) {
    const has = profile.allergens.includes(id);
    updateProfile({
      allergens: has
        ? profile.allergens.filter((a) => a !== id)
        : [...profile.allergens, id],
    });
  }

  const activeProductsCount = products.filter((p) => !removedIds.includes(p.id)).length;
  const visibleRecipes =
    profile.allergens.length > 0
      ? recipes.filter((r) => {
          const text = [r.title, ...r.ingredients.map((i) => `${i.name} ${i.canonical_name_ru}`)].join(" ");
          return !detectAllergenViolation(text, profile.allergens);
        })
      : recipes;

  return (
    <main
      className="min-h-[100dvh] w-full flex items-center justify-center sm:p-4"
      style={{ background: profile.dark ? "#090808" : "#E8E5DF" }}
    >
      {/* Mobile-first PWA Shell: Full-bleed on phone, refined 390–430px frame on desktop */}
      <div
        className="w-full h-[100dvh] sm:max-w-[412px] sm:h-[min(860px,95dvh)] sm:rounded-[38px] overflow-hidden relative flex flex-col sm:shadow-2xl"
        style={{
          background: "var(--bg-canvas)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        {screen === "start" && (
          <StartScreen
            dark={profile.dark}
            allergens={profile.allergens}
            limit={flags.recipes_shown_count}
            isPremium={profile.isPremium}
            recentRecipes={visibleRecipes}
            onOpenCamera={startCameraFlow}
            onUploadFromGallery={handleDirectGalleryUpload}
            onOpenHitl={() => {
              hitlOpenedAtRef.current = Date.now();
              setScreen("hitl");
            }}
            onOpenRecipes={() => setScreen("recipes")}
            onOpenRecipe={(r) => handleOpenRecipe(r, 1, "ingredients", "start")}
            onOpenAllergens={() => {
              setServiceKind("allergens");
              setScreen("service");
            }}
            onOpenProfile={() => setScreen("profile")}
          />
        )}

        {screen === "camera" && (
          <CameraCapture
            captureMode={flags.capture_mode}
            photos={photos}
            onAddPhoto={(photo, originalKb) => {
              setPhotos((prev) => [...prev, photo]);
              emit("photo_captured", {
                photo_index: photo.shelfIndex,
                original_kb: originalKb,
                compressed_kb: photo.sizeKb,
                capture_duration_ms: cameraOpenedAtRef.current
                  ? Date.now() - cameraOpenedAtRef.current
                  : 0,
              });
              showToast(`Полка ${photo.shelfIndex} готова (${photo.sizeKb} КБ)`);
            }}
            onRemovePhoto={(id) =>
              setPhotos((prev) => prev.filter((p) => p.id !== id))
            }
            onToggleCaptureMode={() =>
              updateFlags({
                capture_mode:
                  flags.capture_mode === "multi_shelf" ? "single_frame" : "multi_shelf",
              })
            }
            onBack={() => setScreen("start")}
            onNoCamera={() => {
              setServiceKind("no-camera");
              setScreen("service");
            }}
            onSubmit={() => runRecognition(photos)}
            onManualInput={() => {
              hitlOpenedAtRef.current = Date.now();
              setScreen("hitl");
            }}
          />
        )}

        {screen === "loading" && (
          <AnimatedFridgeScreen
            dark={profile.dark}
            mode={loadingMode}
            limit={flags.recipes_shown_count}
            allergens={profile.allergens}
            foundPreviewItems={
              loadingMode === "generating"
                ? products
                    .filter((p) => !removedIds.includes(p.id))
                    .map((p) => p.display_name_ru)
                : undefined
            }
            onBack={() => setScreen(loadingMode === "generating" ? "hitl" : "camera")}
          />
        )}

        {screen === "hitl" && (
          <HitlScreen
            dark={profile.dark}
            products={products}
            removedIds={removedIds}
            onToggleRemove={(id) =>
              setRemovedIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
              )
            }
            onAddProduct={(prod) => {
              addedInHitlRef.current += 1;
              setProducts((prev) => [prod, ...prev]);
              setRemovedIds((prev) => prev.filter((id) => id !== prod.id));
              showToast(`Добавлено: ${prod.display_name_ru}`);
            }}
            onBackToCamera={() => setScreen("camera")}
            onConfirmAndFindRecipes={runRecipeGeneration}
          />
        )}

        {screen === "recipes" && (
          <RecipesScreen
            dark={profile.dark}
            recipes={visibleRecipes}
            activeProductsCount={activeProductsCount}
            limit={flags.recipes_shown_count}
            showCoverageIndicator={flags.show_coverage_indicator}
            onGoStart={() => setScreen("start")}
            onGoHitl={() => setScreen("hitl")}
            onGoCamera={startCameraFlow}
            onOpenRecipe={(r, rank, tab) =>
              handleOpenRecipe(r, rank, tab, "scan_results")
            }
          />
        )}

        {screen === "detail" && selectedRecipe && (
          <RecipeDetailScreen
            dark={profile.dark}
            recipe={selectedRecipe.recipe}
            initialTab={selectedRecipe.tab}
            portions={profile.portions}
            isFavorite={profile.favorites.some((f) => f.id === selectedRecipe.recipe.id)}
            shoppingItems={profile.shoppingItems}
            onSetPortions={(p) => updateProfile({ portions: p })}
            onToggleFavorite={handleToggleFavorite}
            onToggleShopItem={handleToggleShopItem}
            onBack={() => setScreen("recipes")}
            onCookStarted={() => {
              const isDemo = isStarterDemoInteraction(
                selectedRecipe.recipe,
                selectedRecipe.origin
              );
              emit("cook_started_clicked", {
                recipe_id: selectedRecipe.recipe.id,
                rank_position: selectedRecipe.rank,
                origin: selectedRecipe.origin,
                is_starter_demo: isDemo,
                time_from_camera_ms:
                  !isDemo && cameraOpenedAtRef.current
                    ? Date.now() - cameraOpenedAtRef.current
                    : null,
                time_from_shown_ms:
                  !isDemo && recipesShownAtRef.current
                    ? Date.now() - recipesShownAtRef.current
                    : null,
              });
              showToast("Приятной готовки!");
            }}
            onRate={(ratingVal, lowReasonVal) => {
              const isDemo = isStarterDemoInteraction(
                selectedRecipe.recipe,
                selectedRecipe.origin
              );
              emit("session_rated", {
                recipe_id: selectedRecipe.recipe.id,
                origin: selectedRecipe.origin,
                is_starter_demo: isDemo,
                rating_1_5: ratingVal,
                low_rating_reason: lowReasonVal ?? null,
              });
              showToast(
                lowReasonVal
                  ? `Спасибо! Записали: ${lowReasonVal}`
                  : `Оценка ${ratingVal}★ сохранена`
              );
            }}
          />
        )}

        {screen === "profile" && (
          <ProfileScreen
            dark={profile.dark}
            isPremium={profile.isPremium}
            scansUsed={profile.scansUsed}
            participantCode={participantCode}
            favorites={profile.favorites}
            shoppingItems={profile.shoppingItems}
            scanHistory={profile.scanHistory}
            allergens={profile.allergens}
            portions={profile.portions}
            tastePrefs={profile.tastePrefs}
            experimentFlags={flags}
            onBack={() => setScreen("start")}
            onOpenCamera={startCameraFlow}
            onOpenPaywall={() => {
              setServiceKind("paywall");
              setScreen("service");
              emit("paywall_shown", { source: "profile" });
            }}
            onOpenAllergens={() => {
              setServiceKind("allergens");
              setScreen("service");
            }}
            onOpenRecipes={() => setScreen("recipes")}
            onOpenRecipe={(r) => handleOpenRecipe(r, 1, "ingredients", "profile")}
            onToggleFavorite={handleToggleFavorite}
            onRemoveShopItem={handleToggleShopItem}
            onToggleAllergen={handleToggleAllergen}
            onSetPortions={(p) => updateProfile({ portions: p })}
            onToggleTastePref={(id) =>
              updateProfile({
                tastePrefs: profile.tastePrefs.includes(id)
                  ? profile.tastePrefs.filter((x) => x !== id)
                  : [...profile.tastePrefs, id],
              })
            }
            onSetDark={(dark) => updateProfile({ dark })}
            onUpdateFlags={updateFlags}
            onShowToast={showToast}
          />
        )}

        {screen === "service" && (
          <ServiceScreens
            dark={profile.dark}
            kind={serviceKind}
            scansUsed={profile.scansUsed}
            allergens={profile.allergens}
            savedPhotos={photos}
            errorDetail={errorDetail}
            onToggleAllergen={handleToggleAllergen}
            onClearAllergens={() => {
              updateProfile({ allergens: [] });
              setScreen("start");
              showToast("Фильтр аллергенов сброшен");
            }}
            onDoneAllergens={() => {
              setScreen("start");
              showToast("Настройки аллергенов сохранены");
            }}
            onUploadFromGallery={handleDirectGalleryUpload}
            onOpenCamera={startCameraFlow}
            onOpenManualHitl={() => {
              hitlOpenedAtRef.current = Date.now();
              setScreen("hitl");
            }}
            onRetryNetwork={() => {
              if (retryAction === "recipes") {
                runRecipeGeneration();
              } else {
                runRecognition(photos);
              }
            }}
            onDismissPaywall={() => setScreen("start")}
            onAcceptPilotPaywall={(plan) => {
              emit("paywall_subscribe_clicked", {
                plan,
                price_rub: plan === "month" ? 249 : 2390,
                fake_door: true,
              });
              updateProfile({ isPremium: true });
              showToast("На этапе пилота Premium бесплатный — доступ открыт!");
              setScreen("start");
            }}
          />
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="pointer-events-none fixed sm:absolute bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#21201F] text-white text-xs font-bold shadow-lg whitespace-nowrap max-w-[90%] truncate">
            {toast}
          </div>
        )}
      </div>
    </main>
  );
}
