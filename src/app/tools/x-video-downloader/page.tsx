import { Breadcrumbs } from "@/components/breadcrumbs";
import { StructuredData } from "@/components/structured-data";
import XVideoDownloader from "@/components/tools/x-video-downloader";
import { DATA } from "@/data/resume";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "X Video Downloader: Save X (Twitter) Videos and GIFs as MP4",
  description: "Download videos and GIFs from X (Twitter) posts as MP4 in every available quality. Free, no ads, no sign-up. Files go straight from X to your device.",
  path: "/tools/x-video-downloader",
});

const faq = [
  ["How do I download a video from X?", "Open the post on X, copy its link from the share menu, paste it above and choose a quality. The MP4 is saved to your downloads folder."],
  ["Can I download GIFs from X?", "Yes. X stores GIFs as short MP4 videos, so the tool saves them as MP4 files that play everywhere."],
  ["Why is a post not found?", "Deleted posts, posts from protected accounts and age-restricted posts are not publicly available, so the tool cannot read them."],
  ["Does it work on iPhone and Android?", "Yes. On iOS the file lands in the Files app under Downloads; from there you can save it to Photos."],
  ["Is my data stored?", "No. Only the post ID is looked up on this server. The video downloads directly from X’s video servers to your browser and is never stored or proxied here."],
] as const;

export default function XVideoDownloaderPage() {
  return <main className="space-y-8">
    <StructuredData data={{
      "@context": "https://schema.org",
      "@type": "WebApplication",
      "@id": absoluteUrl("/tools/x-video-downloader#application"),
      name: "X video downloader",
      url: absoluteUrl("/tools/x-video-downloader"),
      description: "Download X (Twitter) videos and GIFs as MP4 in every available quality.",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      browserRequirements: "Requires JavaScript",
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      author: { "@type": "Person", name: DATA.name, url: absoluteUrl("/") },
    }} />
    <StructuredData data={{
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map(([question, answer]) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })),
    }} />
    <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Tools", href: "/tools" }, { name: "X video downloader", href: "/tools/x-video-downloader" }]} />
    <header className="space-y-3">
      <h1 className="text-3xl font-semibold tracking-tight">X video downloader</h1>
      <p className="text-muted-foreground">Paste a post link and save its videos or GIFs as MP4, in every quality X offers.</p>
    </header>
    <XVideoDownloader />
    <article className="prose max-w-full text-pretty leading-relaxed text-muted-foreground dark:prose-invert">
      <h2>What’s different</h2>
      <ul>
        <li>Every quality X stores, from 270p up to 1080p or higher, with resolution and estimated file size.</li>
        <li>Posts with several videos, GIFs and videos inside quoted posts.</li>
        <li>No ads, pop-ups, redirects or sign-up.</li>
        <li>Downloads go directly from X’s video servers to your browser. Nothing is proxied or stored on this server.</li>
        <li>Meaningful file names such as <code>username-postid-720p.mp4</code>.</li>
      </ul>
      <h2>Frequently asked questions</h2>
      {faq.map(([question, answer]) => <section key={question}><h3>{question}</h3><p>{answer}</p></section>)}
      <p>Only download videos you have the right to save, for example your own posts or content whose licence allows it. This tool is independent and not affiliated with X Corp.</p>
    </article>
  </main>;
}
