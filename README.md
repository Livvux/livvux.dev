<div align="center">

# livvux.dev

Personal coding portfolio of **Lucas Kleipoedszus** ([@Livvux](https://github.com/Livvux)) — freelance software developer since 2015, based in Karlsruhe, Germany.

**[livvux.dev](https://livvux.dev)**

</div>

## Stack

Built with Next.js, [shadcn/ui](https://ui.shadcn.com/), and [Magic UI](https://magicui.design/). Content (blog posts) lives as MDX in [`content/`](./content) and is compiled with [content-collections](https://content-collections.dev). All site data (name, socials, skills, projects) is configured in a single file: [`src/data/resume.tsx`](./src/data/resume.tsx).

Based on [dillionverma/portfolio](https://github.com/dillionverma/portfolio) (MIT).

## Development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
pnpm lint     # eslint
pnpm build    # production build
```

## Deployment

Deploys via Dokploy from this public GitHub repository. The multi-stage Dockerfile runs the Next.js standalone server without root. When the WhatsApp blog-status feature is enabled, mount a writable persistent volume for `BLOG_STATUS_STATE_DIR`. See [deployment checks](./docs/deployment-and-privacy-review.md).

## Licensing

Based on Dillion Verma's MIT-licensed starter. Some third-party components have additional terms, including React Bits SpotlightCard (MIT + Commons Clause). Fonts, images, videos and editorial text are not automatically MIT-licensed. See [the license notes](./docs/licensing.md).

## Public page statistics

Umami is configured with the verified website ID in `src/lib/umami.ts`, and the collector is self-hosted at `rpscripts.net`. The loader is limited to public portfolio and blog pages; update the ID only through the reviewed release process. Keep the privacy notice in sync with any changes.

Rendered portfolio and published blog page owners opt in to manual pageviews. Automatic tracking is disabled; tools, APIs, private/unknown paths and `/privacy` have no pageview owner. Query strings, fragments and referrer contents are omitted; sensitive URL parameters, DNT/GPC and the existing preview/noindex flag prevent loading. Blog archive pagination counts each rendered page while reporting the public `/blog` path. Keep the privacy notice in `/privacy` consistent with the self-hosted collector.

An existing Umami SDK or website-ID script prevents this integration from adding a loader or sending through an unknown SDK. The owned SDK object and its `getSession().website` must remain bound to this site's ID before every send. A collector SDK with an incompatible API therefore fails closed.

Focused checks: `node --test tests/umami.test.mjs tests/seo.test.mjs tests/sitemap.test.mjs`. With `UMAMI_FIXTURE_SCRIPT` pointing to the reviewed real SDK, `node --test tests/umami-sdk.test.mjs` verifies existing/late SDK conflicts and matching header/payload/cache binding without network. `tests/umami.browser.cjs` uses Playwright against a local production build; supply the same `UMAMI_FIXTURE_SCRIPT`. For the final pinned-ID gate, set `UMAMI_TEST_WEBSITE_ID` to the actual configured ID and `UMAMI_TEST_HEAD` to the tested commit. It checks the reviewed SDK hash, matching SDK/header/payload IDs, no script HTTP Referer, and absent or origin-only Collect HTTP Referer. All public-looking URLs are intercepted and application requests are forwarded only to the loopback server. The default synthetic ID is only for an explicit fixture build; never deploy it or the earlier fixture build output.
