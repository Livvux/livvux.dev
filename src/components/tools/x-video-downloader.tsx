"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { XPost, XVariant, XVideo } from "@/lib/x-video";

const megabytes = (bytes: number) => (bytes ? `~${(bytes / 1_000_000).toFixed(bytes < 10_000_000 ? 1 : 0)} MB` : "");
const seconds = (ms: number) => (ms ? `${Math.floor(ms / 60_000)}:${String(Math.round((ms % 60_000) / 1000)).padStart(2, "0")}` : "");

function save(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href; link.download = filename; document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function Variant({ variant, filename }: { variant: XVariant; filename: string }) {
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  async function download() {
    setProgress(0); setFailed(false);
    try {
      // video.twimg.com answers 403 to any request carrying a third-party Referer.
      const response = await fetch(variant.url, { referrerPolicy: "no-referrer" });
      if (!response.ok || !response.body) throw new Error(String(response.status));
      const total = Number(response.headers.get("content-length")) || variant.bytes;
      const reader = response.body.getReader();
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let received = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); received += value.byteLength;
        if (total) setProgress(Math.min(99, Math.round((received / total) * 100)));
      }
      save(new Blob(chunks, { type: "video/mp4" }), filename);
    } catch {
      setFailed(true);
    } finally {
      setProgress(null);
    }
  }

  return <li className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-2 first:border-t-0">
    <span className="text-sm"><strong>{variant.height ? `${variant.height}p` : "MP4"}</strong> <span className="text-muted-foreground">{variant.width && variant.height ? `${variant.width}×${variant.height}` : ""} {megabytes(variant.bytes)}</span></span>
    <span className="flex items-center gap-2">
      {failed && <a href={variant.url} target="_blank" rel="noopener noreferrer" className="text-sm underline underline-offset-4">Download failed — open file</a>}
      <Button type="button" size="sm" onClick={download} disabled={progress !== null} aria-label={`Download ${variant.height}p MP4`}>
        {progress === null ? "Download MP4" : `${progress}%`}
      </Button>
    </span>
  </li>;
}

function Video({ post, video, index }: { post: XPost; video: XVideo; index: number }) {
  const best = video.variants[0];
  const base = `${post.author || "x"}-${post.id}${post.videos.length > 1 ? `-${index + 1}` : ""}`;
  return <article className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-[180px_1fr]">
    {video.thumbnail && <Image src={video.thumbnail} alt={`Preview of ${video.kind === "gif" ? "GIF" : "video"} ${index + 1}`} width={best.width || 320} height={best.height || 180} unoptimized referrerPolicy="no-referrer" className="h-auto w-full rounded-md bg-muted object-contain" />}
    <div>
      <p className="text-sm text-muted-foreground">{video.kind === "gif" ? "GIF (saved as MP4)" : "Video"}{video.duration ? ` · ${seconds(video.duration)}` : ""}</p>
      <ul className="mt-1">{video.variants.map((variant) => <Variant key={variant.url} variant={variant} filename={`${base}-${variant.height || "gif"}${variant.height ? "p" : ""}.mp4`} />)}</ul>
    </div>
  </article>;
}

export default function XVideoDownloader() {
  const [url, setUrl] = useState("");
  const [post, setPost] = useState<XPost | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true); setError(""); setPost(null);
    try {
      const response = await fetch(`/api/tools/x-video?url=${encodeURIComponent(url)}`);
      const data = await response.json();
      if (!response.ok) setError(data.error ?? "Something went wrong.");
      else setPost(data);
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return <section className="space-y-4" aria-label="X video downloader">
    <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
      <label htmlFor="x-url" className="sr-only">X post URL</label>
      <input id="x-url" type="text" inputMode="url" required value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://x.com/user/status/…" autoComplete="off" className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" />
      <Button type="submit" size="lg" disabled={loading}>{loading ? "Loading…" : "Get video"}</Button>
    </form>
    <p role="status" aria-live="polite" className="text-sm text-destructive">{error}</p>
    {post && <div className="space-y-3">
      <p className="text-sm"><strong>{post.name}</strong> <span className="text-muted-foreground">@{post.author}</span>{post.text && <span className="mt-1 block text-muted-foreground line-clamp-2">{post.text}</span>}</p>
      {post.videos.map((video, index) => <Video key={video.variants[0].url} post={post} video={video} index={index} />)}
    </div>}
  </section>;
}
