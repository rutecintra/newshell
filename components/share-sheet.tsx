"use client";

import { useEffect, useRef, useState } from "react";
import { TONES, avatarParts } from "@/lib/avatar.js";
import { shortDate } from "@/lib/dates.js";
import type { Dictionary } from "@/lib/dictionary";
import type { PostData } from "@/components/actions";
import { Icon } from "@/components/icons";

type Format = "story" | "post";
const SIZES: Record<Format, [number, number]> = { story: [1080, 1920], post: [1080, 1350] };

function fontVar(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

// Draws the post as a card on the brand background, sized for an Instagram story or feed post.
async function drawCard(post: PostData, format: Format, dict: Dictionary) {
  await document.fonts.ready;
  const sans = fontVar("--font-source-sans", "system-ui, sans-serif");
  const serif = fontVar("--font-newsreader", "Georgia, serif");
  const [W, H] = SIZES[format];
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#c2451a");
  bg.addColorStop(1, "#6e1f07");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const pad = 72;
  const cardX = 80;
  const cardW = W - cardX * 2;
  const textW = cardW - pad * 2;
  const footerH = 200;
  const maxTextH = H - footerH - 2 * pad - 360;

  // Shrink the text until the card fits.
  let size = format === "story" ? 84 : 64;
  let lines: string[] = [];
  for (; size >= 34; size -= 2) {
    ctx.font = `400 ${size}px ${sans}`;
    lines = wrap(ctx, post.short, textW);
    if (lines.length * size * 1.38 <= maxTextH) break;
  }
  const lineH = size * 1.38;
  const headH = 112;
  const cardH = pad + headH + 40 + lines.length * lineH + 36 + 44 + pad;
  const cardY = Math.max(120, (H - footerH - cardH) / 2);

  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = "#faf8f4";
  roundRect(ctx, cardX, cardY, cardW, cardH, 44);
  ctx.shadowColor = "transparent";

  const { initials, tone } = avatarParts(post.outlet);
  const ax = cardX + pad + 56;
  const ay = cardY + pad + 56;
  ctx.fillStyle = TONES[tone];
  ctx.beginPath();
  ctx.arc(ax, ay, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = `600 42px ${sans}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(initials, ax, ay + 2);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const nameX = ax + 56 + 32;
  ctx.fillStyle = "#17140f";
  ctx.font = `600 44px ${sans}`;
  ctx.fillText(post.outlet, nameX, ay - 6, cardX + cardW - pad - nameX);
  ctx.fillStyle = "#5f584f";
  ctx.font = `400 36px ${sans}`;
  ctx.fillText(shortDate(post.sourcePublishedAt), nameX, ay + 42);

  ctx.fillStyle = "#17140f";
  ctx.font = `400 ${size}px ${sans}`;
  let y = cardY + pad + headH + 40 + size;
  for (const line of lines) {
    ctx.fillText(line, cardX + pad, y);
    y += lineH;
  }
  ctx.fillStyle = "#b23a10";
  ctx.font = `600 36px ${sans}`;
  ctx.fillText(`${dict.readThread} →`, cardX + pad, y + 8);

  const fy = H - footerH / 2 - 20;
  ctx.fillStyle = "#faf8f4";
  ctx.beginPath();
  ctx.arc(cardX + 40, fy, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#b23a10";
  ctx.font = `600 50px ${serif}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("N", cardX + 40, fy + 3);
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff";
  ctx.font = `600 46px ${serif}`;
  ctx.fillText(dict.siteName, cardX + 104, fy - 18);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = `400 32px ${sans}`;
  ctx.fillText(window.location.host, cardX + 104, fy + 30);

  return canvas;
}

export function ShareButton({ post, path, dict }: { post: PostData; path: string; dict: Dictionary }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<Format>("story");
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState("");
  const [canNative, setCanNative] = useState(false);
  const [url, setUrl] = useState(path);

  useEffect(() => {
    setUrl(new URL(path, window.location.origin).toString());
    setCanNative(typeof navigator.share === "function");
  }, [path]);

  useEffect(() => {
    if (!open) return;
    let live = true;
    drawCard(post, format, dict).then((canvas) => live && setPreview(canvas.toDataURL("image/png")));
    return () => {
      live = false;
    };
  }, [open, format, post, dict]);

  function flash(message: string) {
    setStatus(message);
    window.setTimeout(() => setStatus(""), 2500);
  }

  async function imageFile() {
    const canvas = await drawCard(post, format, dict);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    return blob ? new File([blob], `noticia-${post.id}-${format}.png`, { type: "image/png" }) : null;
  }

  async function download(file?: File | null) {
    file ??= await imageFile();
    if (!file) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  // Phones open the system sheet with the image, where Instagram shows up; desktops get the file.
  async function shareImage() {
    const file = await imageFile();
    if (file && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await download(file);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      flash(dict.copied);
    } catch {
      window.prompt(dict.copyFallback, url);
    }
  }

  async function native() {
    try {
      await navigator.share({ title: post.title, text: post.short, url });
    } catch {
      // Closed by the reader.
    }
  }

  // ponytail: X counts a link as 23 characters; trim the post so text plus link stays under 280.
  const xText = post.short.length > 250 ? `${post.short.slice(0, 249).trimEnd()}…` : post.short;

  return (
    <>
      <button
        type="button"
        className="action"
        aria-label={dict.share}
        title={dict.share}
        onClick={() => {
          setOpen(true);
          dialogRef.current?.showModal();
        }}
      >
        <Icon name="share" />
      </button>
      <dialog
        ref={dialogRef}
        className="share-sheet"
        aria-labelledby={`share-${post.id}`}
        onClose={() => setOpen(false)}
        onClick={(event) => event.target === dialogRef.current && dialogRef.current?.close()}
      >
        <div className="share-head">
          <h2 id={`share-${post.id}`}>{dict.shareTitle}</h2>
          <button type="button" className="icon-button" aria-label={dict.close} onClick={() => dialogRef.current?.close()}>
            <Icon name="close" />
          </button>
        </div>
        <div className={`share-preview is-${format}`}>
          {preview ? <img src={preview} alt={dict.sharePreview} /> : null}
        </div>
        <div className="share-format" role="radiogroup" aria-label={dict.shareFormat}>
          {(["story", "post"] as const).map((item) => (
            <button
              key={item}
              type="button"
              role="radio"
              aria-checked={format === item}
              onClick={() => setFormat(item)}
            >
              {item === "story" ? dict.shareStory : dict.sharePost}
            </button>
          ))}
        </div>
        <div className="share-targets">
          <button type="button" className="share-target" onClick={shareImage}>
            <span className="share-icon instagram"><Icon name="instagram" /></span>
            {dict.instagram}
          </button>
          <a
            className="share-target"
            href={`https://wa.me/?text=${encodeURIComponent(`${post.short}\n\n${url}`)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="share-icon whatsapp"><Icon name="whatsapp" /></span>
            {dict.whatsapp}
          </a>
          <a
            className="share-target"
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(xText)}&url=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="share-icon x"><Icon name="x" /></span>
            {dict.x}
          </a>
          <button type="button" className="share-target" onClick={copy}>
            <span className="share-icon"><Icon name="link" /></span>
            {dict.copyLink}
          </button>
          <button type="button" className="share-target" onClick={() => download()}>
            <span className="share-icon"><Icon name="download" /></span>
            {dict.downloadImage}
          </button>
          {canNative ? (
            <button type="button" className="share-target" onClick={native}>
              <span className="share-icon"><Icon name="more" /></span>
              {dict.moreOptions}
            </button>
          ) : null}
        </div>
        <p className="share-hint muted small">{dict.instagramHint}</p>
        <p className="share-status" role="status">
          {status}
        </p>
      </dialog>
    </>
  );
}
