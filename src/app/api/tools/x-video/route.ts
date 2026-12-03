import { extractPost, syndicationUrl, tweetId } from "@/lib/x-video";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const lookups: number[] = [];
const MAX_LOOKUPS_PER_MINUTE = 60; // Local backstop; add an ingress quota for global protection.
const headers = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" };
const error = (message: string, status: number) => Response.json({ error: message }, { status, headers });

export async function GET(request: Request) {
  const input = new URL(request.url).searchParams.get("url") ?? "";
  const id = input.length <= 500 ? tweetId(input) : null;
  if (!id) return error("Paste a link to a post on x.com or twitter.com.", 400);

  const now = Date.now();
  while (lookups.length && lookups[0] <= now - 60_000) lookups.shift();
  if (lookups.length >= MAX_LOOKUPS_PER_MINUTE) return error("Too many requests. Try again in a minute.", 429);
  lookups.push(now);

  let response: Response;
  try {
    response = await fetch(syndicationUrl(id), { signal: AbortSignal.timeout(10_000), cache: "no-store" });
  } catch {
    return error("X did not respond. Try again in a moment.", 502);
  }
  if (response.status === 404) return error("This post was not found. It may be deleted, private or age-restricted.", 404);
  if (!response.ok) return error("X did not return this post. Try again in a moment.", 502);

  const post = extractPost(await response.json().catch(() => null));
  if (!post) return error("This post is unavailable. It may be deleted, private or age-restricted.", 404);
  if (!post.videos.length) return error("This post has no video or GIF.", 404);
  return Response.json(post, { headers });
}
