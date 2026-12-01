import { site, absolute } from './site.mjs';

export const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Dates are stored as YYYY-MM-DD and rendered without a timezone shift.
export const displayDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

const navItem = ({ href, label, children }, activePath) => {
  if (children) return `<details class="nav-menu"><summary>${escapeHtml(label)}</summary><div class="nav-panel">${children.map((child) => navItem(child, activePath)).join('')}</div></details>`;
  const current = href === activePath ? ' aria-current="page"' : '';
  return `<a href="${escapeHtml(href)}"${current}>${escapeHtml(label)}</a>`;
};

const navHtml = (activePath) => site.nav.map((item) => navItem(item, activePath)).join('\n          ');

/**
 * The single HTML shell every page goes through. Everything a crawler or a
 * social card needs is emitted here, statically — no client-side JavaScript.
 */
export const layout = ({
  title,
  description,
  path,
  body,
  ogType = 'website',
  article = null,
  jsonLd = null,
  bodyClass = '',
}) => {
  const canonical = absolute(path);
  const pageTitle = path === '/' ? title : `${title} — ${site.title}`;
  const structuredData = jsonLd
    ? `\n  <script type="application/ld+json">${JSON.stringify(jsonLd)
        .replace(/</g, '\\u003c')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029')}</script>`
    : '';

  return `<!doctype html>
<html lang="${site.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${canonical}">
  <meta name="author" content="${escapeHtml(site.author)}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:site_name" content="${escapeHtml(site.title)}">
  <meta property="og:locale" content="${site.locale}">
  <meta property="og:title" content="${escapeHtml(pageTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${absolute(site.ogImage)}">
${article ? `  <meta property="article:published_time" content="${escapeHtml(article.published)}">
  <meta property="article:modified_time" content="${escapeHtml(article.modified)}">
  <meta property="article:author" content="${absolute(site.authorProfile)}">
${article.tags.map((tag) => `  <meta property="article:tag" content="${escapeHtml(tag)}">`).join('\n')}` : ''}
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${absolute(site.ogImage)}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/avatar.jpg">
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(site.title)}" href="/rss.xml">
  <link rel="sitemap" type="application/xml" href="/sitemap.xml">
  <link rel="stylesheet" href="/style.css">${structuredData}
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="wrap">
    <header class="site-header">
      <a class="avatar-link" href="/" aria-label="${escapeHtml(site.title)} — home">
        <img class="avatar" src="${site.avatar}" width="96" height="96"
             alt="Portrait of ${escapeHtml(site.author)}">
      </a>
      <nav class="site-nav" aria-label="Primary">
          ${navHtml(path)}
      </nav>
    </header>
    <main id="main">
${body}
    </main>
    <footer class="site-footer">
      <p>&copy; ${new Date().getUTCFullYear()} ${escapeHtml(site.author)} &middot;
         <a href="/rss.xml">RSS</a></p>
    </footer>
  </div>
</body>
</html>
`;
};

const postListItem = (post) => `        <li class="post-item">
          <a class="post-link" href="${post.url}">${escapeHtml(post.title)}</a>
          <time class="post-date" datetime="${post.date}">${displayDate(post.date)}</time>
          <p class="post-summary">${escapeHtml(post.description)}</p>
        </li>`;

export const postList = (posts) =>
  posts.length
    ? `      <ul class="post-list">
${posts.map(postListItem).join('\n')}
      </ul>`
    : '      <p class="empty">No posts yet.</p>';

export const homeBody = (introHtml, posts) => `      <article class="prose">
${introHtml}
      </article>
      <section class="latest" aria-labelledby="latest-heading">
        <h2 id="latest-heading">Latest posts</h2>
${postList(posts)}
        ${posts.length ? '<p class="more"><a href="/blog/">All posts &rarr;</a></p>' : ''}
      </section>`;

export const pageBody = (html) => `      <article class="prose">
${html}
      </article>`;

export const blogIndexBody = (posts) => `      <h1>Blog</h1>
${postList(posts)}`;

export const postBody = (post) => `      <article class="prose post">
        <h1>${escapeHtml(post.title)}</h1>
        <p class="post-meta">
          <time datetime="${post.date}">${displayDate(post.date)}</time>${
            post.tags.length
              ? ` &middot; <span class="tags">${post.tags.map(escapeHtml).join(', ')}</span>`
              : ''
          }
        </p>
${post.html}
      </article>
      <p class="more"><a href="/blog/">&larr; All posts</a></p>`;

export const notFoundBody = () => `      <article class="prose">
        <h1>Page not found</h1>
        <p>That page does not exist. Try the <a href="/blog/">blog</a> or head
           <a href="/">home</a>.</p>
      </article>`;
