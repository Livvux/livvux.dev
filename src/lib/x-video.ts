export type XVariant = { url: string; bitrate: number; width: number; height: number; bytes: number };
export type XVideo = { kind: "video" | "gif"; thumbnail: string; duration: number; variants: XVariant[] };
export type XPost = { id: string; author: string; name: string; text: string; videos: XVideo[] };

type Raw = Record<string, unknown>;
const HOSTS = /^(?:(?:www|mobile)\.)?(?:x|twitter|fixupx|fxtwitter|vxtwitter|fixvx)\.com$/i;

/** Accepts post URLs from x.com, twitter.com and common embed mirrors, or a bare numeric ID. */
export function tweetId(input: string): string | null {
  const value = input.trim();
  if (/^\d{1,20}$/.test(value)) return value;
  let url: URL;
  try { url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`); } catch { return null; }
  if (!HOSTS.test(url.hostname)) return null;
  return url.pathname.match(/\/status(?:es)?\/(\d{1,20})(?:\/|$)/)?.[1] ?? null;
}

// Same token the official embed widget sends; the endpoint rejects requests without it.
export function syndicationUrl(id: string): string {
  const token = ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, "");
  return `https://cdn.syndication.twimg.com/tweet-result?id=${id}&token=${token}&lang=en`;
}

const str = (value: unknown) => (typeof value === "string" ? value : "");
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : 0);

function videos(tweet: Raw): XVideo[] {
  const media = Array.isArray(tweet.mediaDetails) ? (tweet.mediaDetails as Raw[]) : [];
  return media.flatMap((item) => {
    if (item.type !== "video" && item.type !== "animated_gif") return [];
    const info = (item.video_info ?? {}) as Raw;
    const original = (item.original_info ?? {}) as Raw;
    const duration = num(info.duration_millis);
    const variants = (Array.isArray(info.variants) ? (info.variants as Raw[]) : []).flatMap((variant) => {
      const url = str(variant.url);
      // Only hand the browser direct MP4 files from X's video CDN.
      if (variant.content_type !== "video/mp4" || !/^https:\/\/video\.twimg\.com\//.test(url)) return [];
      const size = url.match(/\/(\d+)x(\d+)\//);
      const bitrate = num(variant.bitrate);
      return [{
        url,
        bitrate,
        width: size ? Number(size[1]) : num(original.width),
        height: size ? Number(size[2]) : num(original.height),
        bytes: Math.round((bitrate * duration) / 8000),
      }];
    }).sort((a, b) => b.width * b.height - a.width * a.height || b.bitrate - a.bitrate);
    if (!variants.length) return [];
    return [{ kind: item.type === "animated_gif" ? "gif" as const : "video" as const, thumbnail: str(item.media_url_https), duration, variants }];
  });
}

/** Normalises a syndication response. Returns null for deleted, private or unavailable posts. */
export function extractPost(data: unknown): XPost | null {
  if (!data || typeof data !== "object") return null;
  const tweet = data as Raw;
  if (tweet.__typename !== "Tweet" || !str(tweet.id_str)) return null;
  const user = (tweet.user ?? {}) as Raw;
  const quoted = tweet.quoted_tweet && typeof tweet.quoted_tweet === "object" ? videos(tweet.quoted_tweet as Raw) : [];
  return {
    id: str(tweet.id_str),
    author: str(user.screen_name),
    name: str(user.name),
    text: str(tweet.text),
    videos: [...videos(tweet), ...quoted],
  };
}
