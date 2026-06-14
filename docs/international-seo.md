# International SEO Checklist

## Hreflang

- Every locale page references itself.
- Every locale page references all alternatives for the same page.
- Each cluster has `x-default`.
- Language codes are valid, for example `pt-BR` and `zh-CN`.
- Hreflang URLs return 200 and match canonical URLs.

## Canonical

- Locale pages self-canonical.
- Never canonical non-primary languages to the primary language.
- Canonical URL appears inside the hreflang cluster.

## Sitemap

- Include canonical URLs only.
- Use absolute HTTPS URLs.
- Include hreflang alternates in XML when managing many locales.
- Submit the root sitemap unless a sitemap index is needed.

## GSC Interpretation

- Root language redirect excluded: usually OK.
- Locale canonical page excluded: investigate.
- Duplicate without user-selected canonical: check canonical consistency.
- Crawled but not indexed: improve content quality and internal links.
