"use client";

import { useState } from "react";
import { Crop, ImageIcon, Trash, Upload, ZoomIn, ZoomOut } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Cropper, CropperCropArea, CropperDescription, CropperImage } from "@/components/ui/cropper";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { useFileUpload } from "@/hooks/use-file-upload";
import { cn } from "@/lib/utils";

// The campaign's 16:9 thumbnail, shown on Discover and on campaign cards. Drop or choose a picture,
// crop it to 16:9, then replace, re-crop or delete it (Origin UI's file-upload hook and cropper).
// SAMPLE: saved as a 1280×720 JPEG in the draft on this device until the engine stores files (E2).

const OUT_W = 1280;
const OUT_H = 720;
const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = "image/png,image/jpeg,image/webp";
type Area = { x: number; y: number; width: number; height: number };

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

async function cropToDataUrl(src: string, area: Area): Promise<string> {
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = OUT_W;
  canvas.height = OUT_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, OUT_W, OUT_H);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function ThumbnailField({ id, value, onChange, error: required }: { id: string; value: string; onChange: (dataUrl: string) => void; error?: string }) {
  // The picture being cropped: a new file, or the saved thumbnail when re-cropping.
  const [source, setSource] = useState<string | null>(null);
  const [area, setArea] = useState<Area | null>(null);
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [{ isDragging, errors }, { handleDragEnter, handleDragLeave, handleDragOver, handleDrop, openFileDialog, getInputProps, clearFiles }] = useFileUpload({
    accept: ACCEPT,
    maxSize: MAX_BYTES,
    onFilesAdded: async (added) => {
      const url = added[0]?.preview;
      if (!url) return;
      setError(null);
      try {
        const img = await loadImage(url);
        if (img.naturalWidth < OUT_W || img.naturalHeight < OUT_H) {
          setError(`This picture is ${img.naturalWidth}×${img.naturalHeight}. Use one at least ${OUT_W}×${OUT_H}.`);
          return;
        }
      } catch {
        setError("We couldn't open that picture. Try a PNG or JPG.");
        return;
      }
      setZoom(1);
      setArea(null);
      setSource(url);
    },
  });
  const message = error ?? (errors.length > 0 ? "Use a PNG, JPG or WebP under 10 MB." : null) ?? required ?? null;

  const close = () => {
    setSource(null);
    clearFiles();
  };
  const apply = async () => {
    if (!source || !area) return;
    setSaving(true);
    try {
      onChange(await cropToDataUrl(source, area));
      close();
    } catch {
      setError("We couldn't crop that picture. Try another one.");
      close();
    } finally {
      setSaving(false);
    }
  };
  const recrop = () => {
    setZoom(1);
    setArea(null);
    setSource(value);
  };

  const dropProps = { onDragEnter: handleDragEnter, onDragLeave: handleDragLeave, onDragOver: handleDragOver, onDrop: handleDrop, "data-dragging": isDragging || undefined };

  return (
    <div className="flex flex-col gap-2">
      <input {...getInputProps({ id })} className="sr-only" aria-label="Upload a thumbnail" tabIndex={-1} />
      {value ? (
        <div {...dropProps} className="group relative aspect-video overflow-hidden rounded-inner bg-muted data-dragging:ring-2 data-dragging:ring-foreground">
          {/* eslint-disable-next-line @next/next/no-img-element -- a data URL on this device */}
          <img src={value} alt="Campaign thumbnail" className="size-full object-cover" />
          <div className="absolute top-2.5 right-2.5 flex gap-1 rounded-full bg-black/60 p-1 backdrop-blur-sm">
            <IconButton label="Replace thumbnail" onClick={openFileDialog}>
              <Upload />
            </IconButton>
            <IconButton label="Crop thumbnail" onClick={recrop}>
              <Crop />
            </IconButton>
            <IconButton label="Delete thumbnail" onClick={() => onChange("")}>
              <Trash />
            </IconButton>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={openFileDialog}
          {...dropProps}
          aria-describedby={message ? `${id}-error` : undefined}
          data-invalid={required ? true : undefined}
          className={cn(
            "flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-inner bg-muted px-6 text-center outline-none transition-colors",
            "hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)] focus-visible:ring-3 focus-visible:ring-ring/50",
            "data-invalid:shadow-[inset_0_0_0_1.5px_var(--destructive)]",
            "data-dragging:bg-brand-100 data-dragging:shadow-[inset_0_0_0_2px_var(--foreground)]",
          )}
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-card shadow-[0_1px_2px_rgb(0_0_0/0.06)]">
            <ImageIcon className="text-muted-foreground" />
          </span>
          <span className="flex flex-col gap-1">
            {/* Phones can't drag files in: they just choose one. */}
            <span className="text-body font-medium">
              {isDragging ? (
                "Drop it here"
              ) : (
                <>
                  <span className="[@media(hover:none)]:hidden">
                    Drop a picture or <span className="underline underline-offset-4">choose one</span>
                  </span>
                  <span className="hidden [@media(hover:none)]:inline">Choose a picture</span>
                </>
              )}
            </span>
            <span className="text-caption text-muted-foreground">16:9, at least 1280×720. PNG, JPG or WebP, up to 10 MB.</span>
          </span>
        </button>
      )}
      {/* A line kept for the error, so it never pushes the form down. */}
      <p id={`${id}-error`} role="alert" className="min-h-[1lh] text-caption text-destructive">
        {message}
      </p>

      <Dialog open={source !== null} onOpenChange={(open) => !open && close()}>
        <DialogContent showCloseButton={false} className="gap-0 overflow-hidden p-0 sm:max-w-[640px]">
          <div className="flex items-center justify-between gap-3 px-5 py-4">
            <DialogTitle className="text-subhead font-semibold">Crop thumbnail</DialogTitle>
            <DialogDescription className="sr-only">Drag the picture to move it, and zoom to fit the 16:9 frame. Arrow keys move it too.</DialogDescription>
          </div>
          {source && (
            <Cropper className="h-64 bg-black sm:h-96" image={source} aspectRatio={16 / 9} zoom={zoom} onZoomChange={setZoom} onCropChange={setArea}>
              <CropperDescription />
              <CropperImage />
              <CropperCropArea className="rounded-thumb" />
            </Cropper>
          )}
          <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-3">
              <ZoomOut className="size-4 shrink-0 text-muted-foreground" />
              <Slider aria-label="Zoom" min={1} max={3} step={0.1} value={[zoom]} onValueChange={([z]) => setZoom(z)} />
              <ZoomIn className="size-4 shrink-0 text-muted-foreground" />
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1 sm:flex-none" onClick={close}>
                Cancel
              </Button>
              <Button className="flex-1 sm:flex-none" disabled={!area || saving} onClick={apply}>
                Use picture
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-full text-white outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white [&_svg]:size-4.5"
    >
      {children}
    </button>
  );
}
