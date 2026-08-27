// Single source of truth for site-wide metadata. Absolute URLs matter here:
// canonical tags, Open Graph, the sitemap and the RSS feed all require them.
export const site = {
  url: 'https://dariomarcelino.com',
  title: 'Dário Marcelino',
  // Used as the visible name in the header, nav and structured data.
  author: 'Dário Marcelino',
  description: 'Personal site and notes of Dário Marcelino.',
  lang: 'en',
  locale: 'en_GB',
  avatar: '/avatar.png',
  // Fallback social preview image for pages without one of their own.
  ogImage: '/avatar.png',
  nav: [
    { href: '/', label: 'Home' },
    { href: '/dario/', label: 'Dário' },
    { href: '/blog/', label: 'Blog' },
  ],
};

export const absolute = (path) => new URL(path, site.url).href;
