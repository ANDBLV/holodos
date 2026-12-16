"use client";

import React, { useEffect, useRef, useState } from "react";
import type { CompressedImage } from "@integrations/schemas";
import { compressToFridgePhoto } from "@/lib/compress-image";
import { IconBack, IconGallery, IconX } from "./Icons";

interface CameraCaptureProps {
  captureMode: "multi_shelf" | "single_frame";
  photos: CompressedImage[];
  onAddPhoto: (photo: CompressedImage, originalKb: number) => void;
  onRemovePhoto: (id: string) => void;
  onToggleCaptureMode: () => void;
  onBack: () => void;
  onNoCamera: () => void;
  onSubmit: () => void;
  onManualInput: () => void;
}

export function CameraCapture({
  captureMode,
  photos,
  onAddPhoto,
  onRemovePhoto,
  onToggleCaptureMode,
  onBack,
  onNoCamera,
  onSubmit,
  onManualInput,
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraDenied, setCameraDenied] = useState(false);
  const [flash, setFlash] = useState(false);
  const [busy, setBusy] = useState(false);

  const maxPhotos = captureMode === "single_frame" ? 1 : 3;

  useEffect(() => {
    let active = true;

    async function startStream() {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        if (active) setCameraDenied(true);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
      } catch {
        if (active) setCameraDenied(true);
      }
    }

    startStream();

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  async function handleShutter() {
    if (busy) return;
    if (photos.length >= maxPhotos) {
      onSubmit();
      return;
    }

    if (!cameraReady || !videoRef.current || videoRef.current.videoWidth === 0) {
      fileInputRef.current?.click();
      return;
    }

    setBusy(true);
    setFlash(true);
    setTimeout(() => setFlash(false), 260);
    try {
      const nextShelf = Math.min(3, photos.length + 1);
      const { photo, originalKb } = await compressToFridgePhoto(videoRef.current, nextShelf);
      onAddPhoto(photo, originalKb);
    } finally {
      setBusy(false);
    }
  }

  async function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;

    setBusy(true);
    try {
      const remaining = Math.max(0, maxPhotos - photos.length);
      const batch = files.slice(0, remaining || 1);
      for (let i = 0; i < batch.length; i++) {
        const shelf = Math.min(3, photos.length + i + 1);
        const { photo, originalKb } = await compressToFridgePhoto(batch[i], shelf);
        onAddPhoto(photo, originalKb);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col bg-[#0D1014] text-white relative overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple={captureMode === "multi_shelf"}
        className="hidden"
        onChange={handleFilesSelected}
      />

      <div className="relative flex-1 overflow-hidden">
        {/* Live Video Stream or Clean Fallback Stage */}
        {!cameraDenied ? (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center space-y-4 bg-gradient-to-b from-[#1B1917] to-[#0D0C0B]">
            <div className="w-16 h-16 rounded-3xl flex items-center justify-center bg-white/10">
              <IconGallery size={28} color="#FF9A6B" />
            </div>
            <div className="space-y-1.5 max-w-[260px]">
              <div className="text-base font-extrabold">Камера не подключена</div>
              <p className="text-xs text-white/70 leading-relaxed">
                Загрузи 1–{maxPhotos} фото полок холодильника из галереи — мы сожмём их на устройстве и распознаем продукты.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 rounded-2xl text-xs font-extrabold cursor-pointer tap-scale glass-btn-orange"
                style={{ background: "#E84C10", color: "#FFFFFF" }}
              >
                Выбрать фото полок
              </button>
              <button
                type="button"
                onClick={onNoCamera}
                className="px-3.5 py-2.5 rounded-2xl text-xs font-bold cursor-pointer tap-scale bg-white/12 text-white"
              >
                Помощь с камерой
              </button>
            </div>
          </div>
        )}

        {flash && <div className="absolute inset-0 bg-white cam-flash pointer-events-none" />}

        {/* Top Liquid Glass Controls */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
          <button
            type="button"
            onClick={onBack}
            aria-label="Назад"
            className="w-9 h-9 rounded-full glass-pill-dark flex items-center justify-center cursor-pointer tap-scale"
          >
            <IconBack size={17} color="#FFFFFF" />
          </button>

          <span className="px-3 py-1.5 rounded-full glass-pill-dark text-xs font-bold tnum">
            {captureMode === "single_frame"
              ? `Общий кадр · ${photos.length}/1`
              : `Полка ${Math.min(photos.length + 1, 3)} из 3`}
          </span>

          <button
            type="button"
            onClick={onToggleCaptureMode}
            className="px-2.5 py-1.5 rounded-full glass-pill-dark text-[11px] font-bold cursor-pointer tap-scale"
            style={{ color: "#FF9A6B" }}
          >
            {captureMode === "multi_shelf" ? "По полкам" : "1 кадр"}
          </button>
        </div>

        {/* Orange Viewfinder Corners */}
        {!cameraDenied && (
          <div className="absolute inset-x-7 top-16 bottom-36 pointer-events-none">
            <div className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] rounded-tl-xl border-[#FF6B2B]" />
            <div className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] rounded-tr-xl border-[#FF6B2B]" />
            <div className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] rounded-bl-xl border-[#FF6B2B]" />
            <div className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] rounded-br-xl border-[#FF6B2B]" />
            <div className="absolute -bottom-7 inset-x-0 text-center">
              <span className="px-3 py-1 rounded-full glass-pill-dark text-[11px] font-semibold text-white/90">
                {captureMode === "multi_shelf"
                  ? "Снимай по одной полке — так точнее"
                  : "Помести весь холодильник в рамку"}
              </span>
            </div>
          </div>
        )}

        {/* Bottom Floating Liquid Glass Camera Controls */}
        <div className="absolute bottom-4 inset-x-3 space-y-2.5 z-10">
          {photos.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {photos.map((p, idx) => (
                <div
                  key={p.id}
                  className="pl-1.5 pr-2.5 py-1 rounded-full glass-pill-dark flex items-center gap-1.5 shrink-0 text-xs"
                >
                  <img
                    src={p.dataUrl}
                    alt={`Полка ${idx + 1}`}
                    className="w-6 h-6 rounded-full object-cover border border-white/30"
                  />
                  <span className="font-semibold">Полка {idx + 1}</span>
                  <span className="f-mono text-[10px] text-white/70">{p.sizeKb} КБ</span>
                  <button
                    type="button"
                    onClick={() => onRemovePhoto(p.id)}
                    aria-label="Удалить фото"
                    className="cursor-pointer ml-0.5"
                  >
                    <IconX size={11} color="#FFFFFF" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="p-2.5 rounded-[28px] glass-dock-dark flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Выбрать из галереи"
              className="w-12 h-12 rounded-2xl bg-white/12 flex items-center justify-center cursor-pointer tap-scale"
            >
              <IconGallery size={19} color="#FFFFFF" />
            </button>

            <button
              type="button"
              onClick={handleShutter}
              disabled={busy}
              aria-label="Снять полку"
              className="w-[62px] h-[62px] rounded-full p-1 border-[3px] border-[#FF6B2B] cursor-pointer tap-scale flex items-center justify-center disabled:opacity-50"
            >
              <span className="w-full h-full rounded-full block bg-white" />
            </button>

            {photos.length > 0 ? (
              <button
                type="button"
                onClick={onSubmit}
                disabled={busy}
                className="min-h-[46px] px-4 rounded-[18px] text-xs font-extrabold cursor-pointer tap-scale glass-btn-orange"
                style={{ background: "#E84C10", color: "#FFFFFF" }}
              >
                Готово ({photos.length}) →
              </button>
            ) : (
              <button
                type="button"
                onClick={onManualInput}
                className="min-h-[46px] px-3 rounded-[18px] text-xs font-bold cursor-pointer tap-scale bg-white/12 text-white"
              >
                Вручную
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
