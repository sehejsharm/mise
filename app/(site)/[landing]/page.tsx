import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHero from "@/components/page/PageHero";
import { FaqList, FinalCta, JsonLd } from "@/components/ui/blocks";
import { ButtonLink } from "@/components/ui/primitives";
import { landingBySlug, landingPages } from "@/content/landing-pages";
import { absoluteUrl } from "@/content/site";
import { baseNodes, breadcrumbNode, faqNode, ids, webPageNode } from "@/lib/schema";
import { buildMetadata, type PageMeta } from "@/lib/seo";

/**
 * Keyword landing pages (content/landing-pages.ts). Listed in sitemap.xml only;
 * nothing in the site's navigation links here.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return landingPages.map((p) => ({ landing: p.slug }));
}

const UPDATED = "2026-12-21";

function metaFor(slug: string): PageMeta | null {
  const p = landingBySlug(slug);
  if (!p) return null;
  return {
    path: `/${p.slug}`,
    title: p.title,
    description: p.description,
    h1: p.h1,
    primaryKeyword: p.keyword,
    ogTitle: p.ogTitle,
    ogDescription: p.ogDescription,
    ogImageAlt: `${p.software} interface`,
    eyebrow: "Mise Hotel",
    updated: UPDATED,
  };
}

export async function generateMetadata({ params }: { params: Promise<{ landing: string }> }): Promise<Metadata> {
  const meta = metaFor((await params).landing);
  return meta ? buildMetadata(meta) : {};
}

export default async function LandingPage({ params }: { params: Promise<{ landing: string }> }) {
  const { landing } = await params;
  const page = landingBySlug(landing);
  const meta = metaFor(landing);
  if (!page || !meta) notFound();
  const crumbs = [{ name: page.keyword.replace(/^./, (c) => c.toUpperCase()), path: meta.path }];
  return (
    <>
      <JsonLd
        nodes={[
          ...baseNodes(),
          webPageNode({ path: meta.path, name: meta.title, description: meta.description, updated: UPDATED, about: ids.software }),
          breadcrumbNode(meta.path, crumbs),
          {
            "@type": "SoftwareApplication",
            name: page.software,
            url: absoluteUrl(meta.path),
            description: page.description,
            applicationCategory: "BusinessApplication",
            operatingSystem: "Web, iOS, Android",
            featureList: [
              "Existing hotel SOPs run as timed mobile tasks",
              "Mandatory live-camera photo gates",
              "Remote supervisor sign-off",
              "Audit-ready service record",
              "No PMS integration required",
            ],
            ...({ brand: { "@id": ids.org } } as object),
          },
          faqNode(meta.path, page.faqs),
        ]}
      />
      <PageHero crumbs={crumbs} eyebrow="Mise Hotel" title={page.h1} updated={UPDATED} lede={<p>{page.intro}</p>}>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/demo" arrow trackLocation={`landing-${page.slug}`}>
            {page.cta}
          </ButtonLink>
          <ButtonLink href="/platform" variant="ghost">
            Explore the Mise Hotel platform
          </ButtonLink>
        </div>
      </PageHero>

      <div className="container-page pb-16">
        {page.sections.map((s) => (
          <section key={s.h2} className="mt-12 first:mt-0">
            <h2 className="max-w-3xl font-display text-[clamp(1.5rem,2.8vw,2.1rem)] leading-[1.12] font-semibold text-ink">{s.h2}</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {s.items.map((i) => (
                <div key={i.h3} className="rounded-2xl border border-line bg-surface/60 p-6">
                  <h3 className="font-display text-[1.08rem] leading-snug font-semibold text-ink">{i.h3}</h3>
                  {i.body ? <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{i.body}</p> : null}
                </div>
              ))}
            </div>
          </section>
        ))}

        <section aria-labelledby="landing-faq" className="mt-16 max-w-3xl">
          <h2 id="landing-faq" className="font-display text-[clamp(1.5rem,2.6vw,2rem)] font-semibold text-ink">
            Frequently asked questions about {page.keyword}
          </h2>
          <FaqList items={page.faqs} className="mt-6" />
        </section>

        <section aria-label="Learn more" className="mt-14 max-w-3xl space-y-2 text-[1rem] text-muted">
          <p>
            Discover the full{" "}
            <Link href="/" className="text-ink underline decoration-gold/60 underline-offset-4 hover:text-gold-ink">
              Mise Hotel operations platform
            </Link>{" "}
            for multi-department hospitality teams, or see{" "}
            <Link href="/how-it-works" className="text-ink underline decoration-gold/60 underline-offset-4 hover:text-gold-ink">
              how Mise works
            </Link>{" "}
            on a live shift.
          </p>
          <p>
            <Link href="/demo" className="text-ink underline decoration-gold/60 underline-offset-4 hover:text-gold-ink">
              Schedule a personalised 15-minute live demo
            </Link>{" "}
            using one of your property&apos;s actual SOP checklists.
          </p>
        </section>
      </div>

      <FinalCta location={`landing-${page.slug}`} />
    </>
  );
}
