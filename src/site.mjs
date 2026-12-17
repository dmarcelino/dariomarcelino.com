// Single source of truth for site-wide metadata. Absolute URLs matter here:
// canonical tags, Open Graph, the sitemap and the RSS feed all require them.
export const site = {
  url: 'https://dariomarcelino.com',
  title: 'Dário Marcelino',
  // Used as the visible name in the header, nav and structured data.
  author: 'Dário Marcelino',
  authorProfile: '/dario/',
  authorProfiles: [
    'https://github.com/dmarcelino',
    'https://www.linkedin.com/in/dmarcelino/',
  ],
  authorJobTitle: 'Software engineer and technical lead',
  authorKnowsAbout: [
    'Java',
    'Python',
    'Amazon Web Services',
    'distributed systems',
    'technical design',
    'product delivery',
    'engineering coaching',
    'Home Assistant',
    'Raspberry Pi',
  ],
  description: 'Personal site and notes of Dário Marcelino.',
  lang: 'en',
  locale: 'en_GB',
  avatar: '/avatar.jpg',
  // Fallback social preview image for pages without one of their own.
  ogImage: '/avatar.jpg',
  nav: [
    { href: '/', label: 'Home' },
    { href: '/dario/', label: 'Dário' },
    { href: '/blog/', label: 'Blog' },
    { label: 'Projects', children: [
      { label: 'Tabby plugins', children: [
        { href: 'https://tabby-tomux.dariomarcelino.com', label: 'tomux' },
        { href: 'https://tabby-drop-n-paste.dariomarcelino.com', label: 'drop-n-paste' },
        { href: 'https://tabby-bell-indicator.dariomarcelino.com', label: 'bell-indicator' },
        { href: 'https://tabby-browser-picker.dariomarcelino.com/', label: 'browser-picker' },
      ] },
    ] },
  ],
};

export const absolute = (path) => new URL(path, site.url).href;
