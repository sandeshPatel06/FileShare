"use client";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Copy, CheckCheck, ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { showToast } from "@/components/ui/Toast";
import { copyToClipboard } from "@/lib/clipboard";

interface QRCodeModalProps {
  open:    boolean;
  onClose: () => void;
  slug:    string;
}

export function QRCodeModal({ open, onClose, slug }: QRCodeModalProps) {
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const qrCardRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, lastX: 0, lastY: 0, lastTime: 0 });
  const prefix = typeof window !== "undefined" && window.location.pathname.startsWith("/projects") ? "/projects" : "/s";
  const url = typeof window !== "undefined" ? `${window.location.origin}${prefix}/${slug}` : `${prefix}/${slug}`;

  useEffect(() => {
    if (!open) return;
    let active = true;
    QRCode.toDataURL(url, {
      width: 360,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [open, url]);

  async function handleCopy() {
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopied(true);
      showToast("Share link copied to clipboard!", "success");
      setTimeout(() => setCopied(false), 2000);
    } else {
      showToast("Failed to copy link", "error");
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Scan QR Code to Open Space"
      maxWidth="max-w-xs sm:max-w-sm"
      footer={
        <div className="flex flex-col gap-2 w-full">
          <a href={url} target="_blank" rel="noopener noreferrer" className="w-full min-w-0 max-w-full shrink-0 block">
            <Button variant="outline" size="md" icon={<ExternalLink size={16} />} className="w-full text-sm font-bold">
              Open in new tab
            </Button>
          </a>
        </div>
      }
    >
      <div className="flex flex-col items-center justify-center pt-2 text-center w-full min-w-0 max-w-full overflow-x-hidden">
        {/* QR Code Card Frame — bg-white kept intentionally for QR scanner contrast + velocity tilt */}
        <div
          ref={qrCardRef}
          onPointerDown={(e) => {
            if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            dragRef.current = {
              active: true,
              startX: e.clientX,
              startY: e.clientY,
              lastX: e.clientX,
              lastY: e.clientY,
              lastTime: performance.now(),
            };
          }}
          onPointerMove={(e) => {
            const s = dragRef.current;
            const card = qrCardRef.current;
            if (!s.active || !card) return;
            const now = performance.now();
            const dt = Math.max(8, now - s.lastTime);
            const vx = (e.clientX - s.lastX) / dt;
            const vy = (e.clientY - s.lastY) / dt;
            s.lastX = e.clientX;
            s.lastY = e.clientY;
            s.lastTime = now;
            const dx = Math.max(-24, Math.min(24, (e.clientX - s.startX) * 0.25));
            const dy = Math.max(-16, Math.min(16, (e.clientY - s.startY) * 0.25));
            const rotZ = Math.max(-14, Math.min(14, vx * 10 + dx * 0.2));
            const rotX = Math.max(-12, Math.min(12, -vy * 9));
            const rotY = Math.max(-14, Math.min(14, vx * 12));
            card.style.transition = "transform 70ms linear";
            card.style.transform = `perspective(700px) translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;
          }}
          onPointerUp={() => {
            if (!dragRef.current.active) return;
            dragRef.current.active = false;
            if (qrCardRef.current) {
              qrCardRef.current.style.transition = "transform 460ms cubic-bezier(0.22, 1, 0.36, 1)";
              qrCardRef.current.style.transform = "";
            }
          }}
          onPointerCancel={() => {
            dragRef.current.active = false;
            if (qrCardRef.current) {
              qrCardRef.current.style.transition = "transform 460ms cubic-bezier(0.22, 1, 0.36, 1)";
              qrCardRef.current.style.transform = "";
            }
          }}
          className="p-4 rounded-2xl bg-white border border-[var(--border-color)] shadow-md mb-4 shrink-0 max-w-full cursor-grab active:cursor-grabbing touch-none select-none"
        >
          {qrDataUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={qrDataUrl}
              alt={`QR code for ${url}`}
              width={180}
              height={180}
              className="rounded-xl max-w-full h-auto select-none"
            />
          ) : (
            <div
              className="w-[180px] h-[180px] rounded-xl skeleton skeleton-shimmer"
              aria-label="Generating QR code"
            />
          )}
        </div>

        <p className="text-xs text-[var(--text-muted)] font-medium mb-4 w-full min-w-0 max-w-full break-words px-2">
          Scan this QR code using your phone camera to open <span className="text-[var(--accent-indigo)] font-extrabold font-mono break-all">/s/{slug}</span> instantly.
        </p>

        {/* URL Copy Bar */}
        <div className="glass-input w-full min-w-0 max-w-full flex items-center rounded-xl p-1 mb-2 shrink-0">
          <input
            readOnly
            value={url}
            aria-label="Share link"
            className="flex-1 min-w-0 w-full px-3 py-2 text-xs text-[var(--text-main)] bg-transparent outline-none font-mono truncate select-all font-bold"
          />
          <Button
            size="md"
            variant={copied ? "success" : "secondary"}
            icon={copied ? <CheckCheck size={14} className="text-white" /> : <Copy size={14} />}
            onClick={handleCopy}
            className="shrink-0 text-xs font-bold min-h-10 px-4"
          >
            {copied ? "Copied!" : "Copy"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
