"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Live webcam preview -> capture a still photo as a JPEG Blob.
 * Requires HTTPS (or localhost) and the browser's camera permission.
 */
export function WebcamCapture({ onCapture, onClose }: { onCapture: (photo: Blob) => Promise<void>; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [preview, setPreview] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(async () => {
    setError(null);
    setReady(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser does not support camera access. Use the file upload instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setReady(true);
      }
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      setError(
        name === "NotAllowedError"
          ? "Camera permission was denied. Allow camera access in the browser's address bar and try again."
          : name === "NotFoundError"
            ? "No camera found on this device. Use the file upload instead."
            : "Could not start the camera. Close other apps using it and try again.",
      );
    }
  }, []);

  useEffect(() => {
    start();
    return stop;
  }, [start, stop]);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.url);
    },
    [preview],
  );

  function capture() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    // Scale down large frames to keep uploads small (max 1280px wide).
    const scale = Math.min(1, 1280 / (video.videoWidth || 1280));
    canvas.width = Math.round((video.videoWidth || 1280) * scale);
    canvas.height = Math.round((video.videoHeight || 720) * scale);
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return setError("Could not capture the photo. Try again.");
        setPreview({ blob, url: URL.createObjectURL(blob) });
        stop();
      },
      "image/jpeg",
      0.85,
    );
  }

  async function save() {
    if (!preview) return;
    setBusy(true);
    try {
      await onCapture(preview.blob);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && <p className="alert-error">{error}</p>}
      <div className="relative aspect-video overflow-hidden rounded-lg bg-ink">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview.url} alt="Captured" className="h-full w-full object-contain" />
        ) : (
          <video ref={videoRef} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
        )}
        {!ready && !preview && !error && <p className="absolute inset-0 flex items-center justify-center text-sm text-white/70">Starting camera...</p>}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={onClose}>
          Close
        </button>
        {preview ? (
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setPreview(null);
                start();
              }}
              disabled={busy}
            >
              Retake
            </button>
            <button type="button" className="btn-primary" onClick={save} disabled={busy}>
              {busy ? "Saving..." : "Use this photo"}
            </button>
          </>
        ) : (
          <button type="button" className="btn-primary" onClick={capture} disabled={!ready}>
            Capture photo
          </button>
        )}
      </div>
    </div>
  );
}
