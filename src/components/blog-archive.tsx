import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getPosts, hrefFor, type PostLang } from "@/lib/posts";
import { paginate } from "@/lib/pagination";
import { BLOG_PAGE_SIZE, blogPageHref, parseBlogPage } from "@/lib/blog-pagination";
import { absoluteUrl, pageMetadata, postUrl } from "@/lib/seo";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { StructuredData } from "@/components/structured-data";
import { UmamiPageview } from "@/components/umami-pageview";

export type BlogPageProps = { searchParams: Promise<{ page?: string | string[] }> };

const COPY = {
  en: {
    title: "Blog: AI, Development & Open Source",
    description: "Practical articles on AI, software development, open-source tools and building in public by Lucas Kleipoedszus. Available in English and German.",
    intro: "Notes on AI, development, open source, and building in public.",
    locale: "en_US",
    owner: "blog",
    home: "Home",
    page: "Page",
    of: "of",
    posts: "posts",
    languageNav: "Blog language",
    paginationNav: "Blog pagination",
    empty: "No blog posts yet. Check back soon!",
    previous: "Previous",
    next: "Next",
  },
  de: {
    title: "Blog: KI, Entwicklung & Open Source",
    description: "Artikel über KI, Softwareentwicklung, Open Source und eigene Projekte von Lucas Kleipoedszus.",
    intro: "Artikel über KI, Entwicklung, Open Source und eigene Projekte.",
    locale: "de_DE",
    owner: "blog-de",
    home: "Startseite",
    page: "Seite",
    of: "von",
    posts: "Artikel",
    languageNav: "Blogsprache",
    paginationNav: "Blogseitennavigation",
    empty: "Noch keine Blogartikel vorhanden.",
    previous: "Zurück",
    next: "Weiter",
  },
} as const;

const LANGUAGES = [["en", "English"], ["de", "Deutsch"]] as const;

async function archiveState(lang: PostLang, searchParams: BlogPageProps["searchParams"]) {
  const { page: requestedPage } = await searchParams;
  // The English archive lists every post (EN-preferred); the German one only German posts.
  const posts = getPosts(lang === "de" ? "de" : undefined);
  const page = parseBlogPage(requestedPage, Math.ceil(posts.length / BLOG_PAGE_SIZE));
  if (page === null) notFound();
  // One URL for the first page; normalize ?page=02 instead of duplicating page 2.
  if (requestedPage !== undefined && (page === 1 || requestedPage !== String(page))) {
    permanentRedirect(blogPageHref(page, lang));
  }
  return { posts, page };
}

export async function archiveMetadata(lang: PostLang, searchParams: BlogPageProps["searchParams"]): Promise<Metadata> {
  const { page } = await archiveState(lang, searchParams);
  const copy = COPY[lang];
  const path = blogPageHref(page, lang);
  const metadata = pageMetadata({
    title: page === 1 ? copy.title : `Blog — ${copy.page} ${page}`,
    description: `${page > 1 ? `${copy.page} ${page}: ` : ""}${copy.description}`,
    path,
    image: "/blog/opengraph-image",
  });
  return {
    ...metadata,
    alternates: { canonical: absoluteUrl(path), ...(page === 1 ? { languages: { en: absoluteUrl("/blog"), de: absoluteUrl("/blog/de") } } : {}) },
    openGraph: { ...metadata.openGraph, locale: copy.locale },
  };
}

export async function BlogArchive({ lang, searchParams }: BlogPageProps & { lang: PostLang }) {
  const { posts, page } = await archiveState(lang, searchParams);
  const { items, pagination } = paginate(posts, { page, pageSize: BLOG_PAGE_SIZE });
  const copy = COPY[lang];
  const path = blogPageHref(page, lang);
  return (
    <main id="blog" lang={lang === "de" ? "de" : undefined}>
      <UmamiPageview path={blogPageHref(1, lang)} title={copy.title} ownerKey={`${copy.owner}:${page}`} />
      <Breadcrumbs items={[{ name: copy.home, href: "/" }, { name: "Blog", href: blogPageHref(1, lang) }, ...(page > 1 ? [{ name: `${copy.page} ${page}`, href: path }] : [])]} />
      <StructuredData data={{
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "@id": absoluteUrl(path),
        url: absoluteUrl(path),
        name: page === 1 ? "Blog" : `Blog — ${copy.page} ${page}`,
        isPartOf: { "@id": absoluteUrl("/#website") },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: items.length,
          itemListElement: items.map((post, index) => ({
            "@type": "ListItem",
            position: (page - 1) * BLOG_PAGE_SIZE + index + 1,
            name: post.title,
            url: postUrl(post),
          })),
        },
      }} />
      <h1 className="text-2xl font-semibold tracking-tight mb-2">
        Blog{page > 1 ? ` — ${copy.page} ${page}` : ""}
        <span className="ml-2 bg-card border border-border rounded-md px-2 py-1 text-muted-foreground text-sm">{`${posts.length} ${copy.posts}`}</span>
      </h1>
      <p className="text-sm text-muted-foreground mb-3">{copy.intro}</p>
      <nav aria-label={copy.languageNav} className="mb-8 flex gap-3 text-sm">
        {LANGUAGES.map(([code, name]) => code === lang
          ? <span key={code} aria-current="page" className="font-semibold">{name}</span>
          : <Link key={code} href={blogPageHref(1, code)} hrefLang={code} className="underline underline-offset-4">{name}</Link>)}
      </nav>
      {items.length > 0 ? (
        <ol start={(page - 1) * BLOG_PAGE_SIZE + 1} className="flex flex-col gap-6">
          {items.map((post) => (
            <li key={hrefFor(post)}>
              <article className="space-y-2">
                <h2 className="tracking-tight text-lg font-medium">
                  <Link href={hrefFor(post)} className="hover:underline underline-offset-4 focus-visible:underline">{post.title}</Link>
                </h2>
                <time dateTime={post.publishedAt} className="block text-xs text-muted-foreground">{post.publishedAt.slice(0, 10)}</time>
                <p className="text-sm text-muted-foreground leading-relaxed">{post.summary}</p>
              </article>
            </li>
          ))}
        </ol>
      ) : <p className="text-muted-foreground py-12">{copy.empty}</p>}
      {pagination.totalPages > 1 && (
        <nav aria-label={copy.paginationNav} className="mt-8 space-y-4">
          <p className="text-sm text-muted-foreground">{`${copy.page} ${page} ${copy.of} ${pagination.totalPages}`}</p>
          <div className="flex flex-wrap gap-2">
            {pagination.hasPreviousPage && <Link href={blogPageHref(page - 1, lang)} rel="prev" className="rounded-lg border px-3 py-2 text-sm hover:bg-accent/50">{copy.previous}</Link>}
            {Array.from({ length: pagination.totalPages }, (_, index) => index + 1).map((number) => (
              <Link key={number} href={blogPageHref(number, lang)} aria-label={`${copy.page} ${number}`} aria-current={page === number ? "page" : undefined} className="rounded-lg border px-3 py-2 text-sm hover:bg-accent/50 aria-[current=page]:bg-accent">{number}</Link>
            ))}
            {pagination.hasNextPage && <Link href={blogPageHref(page + 1, lang)} rel="next" className="rounded-lg border px-3 py-2 text-sm hover:bg-accent/50">{copy.next}</Link>}
          </div>
        </nav>
      )}
    </main>
  );
}
