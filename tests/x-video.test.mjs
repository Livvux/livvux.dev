import assert from "node:assert/strict";
import { test } from "node:test";
import { tweetId, syndicationUrl, extractPost } from "../src/lib/x-video.ts";

test("tweetId accepts X and Twitter post URLs and bare IDs", () => {
  for (const input of [
    "https://x.com/elonmusk/status/1585341984679469056",
    "https://twitter.com/elonmusk/status/1585341984679469056?s=20",
    "mobile.twitter.com/elonmusk/status/1585341984679469056/video/1",
    "https://x.com/i/status/1585341984679469056",
    "https://fxtwitter.com/elonmusk/statuses/1585341984679469056",
    " 1585341984679469056 ",
  ]) assert.equal(tweetId(input), "1585341984679469056", input);
});

test("tweetId rejects other hosts and non-post URLs", () => {
  for (const input of ["https://evil.com/a/status/1", "https://x.com.evil.com/a/status/1", "https://x.com/elonmusk", "javascript:alert(1)", "", "123456789012345678901"]) {
    assert.equal(tweetId(input), null, input);
  }
});

test("syndicationUrl derives the embed token", () => {
  assert.match(syndicationUrl("1585341984679469056"), /^https:\/\/cdn\.syndication\.twimg\.com\/tweet-result\?id=1585341984679469056&token=[a-z0-9]+&lang=en$/);
});

const variant = (bitrate, size, host = "video.twimg.com") => ({ bitrate, content_type: "video/mp4", url: `https://${host}/ext_tw_video/1/pu/vid/${size}/a.mp4?tag=14` });

test("extractPost keeps MP4 variants, sorts by resolution and includes GIFs and quoted videos", () => {
  const post = extractPost({
    __typename: "Tweet",
    id_str: "42",
    text: "hello",
    user: { screen_name: "someone", name: "Some One" },
    mediaDetails: [
      { type: "photo", media_url_https: "https://pbs.twimg.com/media/p.jpg" },
      {
        type: "video",
        media_url_https: "https://pbs.twimg.com/thumb.jpg",
        video_info: { duration_millis: 8000, variants: [
          { content_type: "application/x-mpegURL", url: "https://video.twimg.com/pl.m3u8" },
          variant(256000, "480x270"),
          variant(2176000, "1280x720"),
          variant(9999999, "4000x4000", "evil.com"),
        ] },
      },
      { type: "animated_gif", media_url_https: "https://pbs.twimg.com/gif.jpg", original_info: { width: 498, height: 280 }, video_info: { variants: [{ bitrate: 0, content_type: "video/mp4", url: "https://video.twimg.com/tweet_video/x.mp4" }] } },
    ],
    quoted_tweet: { mediaDetails: [{ type: "video", media_url_https: "q.jpg", video_info: { duration_millis: 1000, variants: [variant(832000, "640x360")] } }] },
  });
  assert.equal(post.author, "someone");
  assert.equal(post.videos.length, 3);
  const [video, gif, quoted] = post.videos;
  assert.deepEqual(video.variants.map((v) => v.height), [720, 270]);
  assert.equal(video.variants[0].bytes, 2176000);
  assert.equal(gif.kind, "gif");
  assert.deepEqual([gif.variants[0].width, gif.variants[0].height], [498, 280]);
  assert.equal(quoted.variants[0].width, 640);
});

test("extractPost returns null for tombstones and malformed data", () => {
  assert.equal(extractPost({ __typename: "TweetTombstone" }), null);
  assert.equal(extractPost(null), null);
  assert.equal(extractPost("x"), null);
});
