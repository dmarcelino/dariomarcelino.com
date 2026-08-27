import { readdir, readFile, mkdir, writeFile, rm, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { marked } from 'marked';
import { site, absolute } from './site.mjs';
import {
  layout,
  homeBody,
  pageBody,
  blogIndexBody,
  postBody,
  notFoundBody,
  escapeHtml,
} from './templates.mjs';

const root = path.resolve(fileURLToPath(import.meta.url), '../..');
const dirs = {
  posts: path.join(root, 'posts'),
  content: path.join(root, 'content'),
  static: path.join(root, 'static'),
  dist: path.join(root, 'dist'),
};

marked.setOptions({ gfm: true, breaks: false });

// Emitted as-is: indenting the output would add leading whitespace inside
// <pre> blocks, which is significant.
const renderMarkdown = (md) => marked.parse(md).trim();

const SLUG_RE = /^(?:(\d{4}-\d{2}-\d{2})-)?(.+)\.md$/;

async function readPosts() {
  if (!existsSync(dirs.posts)) return [];
  const files = (await readdir(dirs.posts)).filter((f) => f.endsWith('.md')).sort();
  const posts = [];

  for (const file of files) {
    const raw = await readFile(path.join(dirs.posts, file), 'utf8');
    const { data, content } = matter(raw);
    const parsed = SLUG_RE.exec(file);
    const slug = data.slug ?? parsed[2];

    if (data.draft === true) continue;

    // Fail loudly rather than shipping a page with broken metadata.
    if (!data.title) throw new Error(`posts/${file}: missing "title" in frontmatter`);
    const date = data.date ? toIsoDate(data.date, file) : parsed[1];
    if (!date) throw new Error(`posts/${file}: missing "date" in frontmatter or filename`);
    if (!data.description) throw new Error(`posts/${file}: missing "description" in frontmatter`);

    posts.push({
      slug,
      title: String(data.title),
      description: String(data.description),
      date,
      updated: data.updated ? toIsoDate(data.updated, file) : date,
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      url: `/blog/${slug}/`,
      html: renderMarkdown(content),
    });
  }

  // Newest first, with the slug as a stable tiebreaker for same-day posts.
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

/** gray-matter turns unquoted YAML dates into Date objects; normalise to YYYY-MM-DD. */
function toIsoDate(value, file) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const text = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new Error(`posts/${file}: date "${text}" must be YYYY-MM-DD`);
  }
  return text;
}

async function readContentPage(name) {
  const raw = await readFile(path.join(dirs.content, `${name}.md`), 'utf8');
  const { data, content } = matter(raw);
  if (!data.title) throw new Error(`content/${name}.md: missing "title" in frontmatter`);
  if (!data.description) throw new Error(`content/${name}.md: missing "description"`);
  return {
    title: String(data.title),
    description: String(data.description),
    html: renderMarkdown(content),
  };
}

async function writePage(routePath, html) {
  const target =
    routePath === '/404.html'
      ? path.join(dirs.dist, '404.html')
      : path.join(dirs.dist, routePath.replace(/^\//, ''), 'index.html');
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, html, 'utf8');
}

const xml = (value) => escapeHtml(value).replace(/&#39;/g, '&apos;');

function sitemapXml(routes) {
  const entries = routes
    .map(
      ({ path: p, lastmod }) => `  <url>
    <loc>${absolute(p)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}
  </url>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

function rssXml(posts, buildDate) {
  const items = posts
    .map(
      (post) => `    <item>
      <title>${xml(post.title)}</title>
      <link>${absolute(post.url)}</link>
      <guid isPermaLink="true">${absolute(post.url)}</guid>
      <pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${xml(post.description)}</description>
    </item>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(site.title)}</title>
    <link>${site.url}/</link>
    <description>${xml(site.description)}</description>
    <language>${site.lang}</language>
    <lastBuildDate>${buildDate}</lastBuildDate>
    <atom:link href="${absolute('/rss.xml')}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}

async function build() {
  const started = Date.now();
  await rm(dirs.dist, { recursive: true, force: true });
  await mkdir(dirs.dist, { recursive: true });

  const posts = await readPosts();
  const home = await readContentPage('home');
  const about = await readContentPage('dario');

  const personLd = {
    '@type': 'Person',
    name: site.author,
    url: absolute('/'),
    image: absolute(site.avatar),
  };

  await writePage(
    '/',
    layout({
      title: site.title,
      description: home.description,
      path: '/',
      body: homeBody(home.html, posts.slice(0, 3)),
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: site.title,
        url: absolute('/'),
        description: site.description,
        author: personLd,
      },
    })
  );

  await writePage(
    '/dario/',
    layout({
      title: about.title,
      description: about.description,
      path: '/dario/',
      ogType: 'profile',
      body: pageBody(about.html),
      jsonLd: { '@context': 'https://schema.org', ...personLd, description: about.description },
    })
  );

  await writePage(
    '/blog/',
    layout({
      title: 'Blog',
      description: `Writing by ${site.author} on software, engineering and whatever else is on my mind.`,
      path: '/blog/',
      body: blogIndexBody(posts),
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: `${site.title} — Blog`,
        url: absolute('/blog/'),
        author: personLd,
        blogPost: posts.map((post) => ({
          '@type': 'BlogPosting',
          headline: post.title,
          url: absolute(post.url),
          datePublished: post.date,
        })),
      },
    })
  );

  for (const post of posts) {
    await writePage(
      post.url,
      layout({
        title: post.title,
        description: post.description,
        path: post.url,
        ogType: 'article',
        body: postBody(post),
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.description,
          datePublished: post.date,
          dateModified: post.updated,
          url: absolute(post.url),
          mainEntityOfPage: absolute(post.url),
          author: personLd,
          keywords: post.tags.join(', ') || undefined,
        },
      })
    );
  }

  // Excluded from the sitemap on purpose — an indexed 404 is a soft-404 signal.
  await writeFile(
    path.join(dirs.dist, '404.html'),
    layout({
      title: 'Page not found',
      description: 'That page does not exist.',
      path: '/404.html',
      body: notFoundBody(),
    }),
    'utf8'
  );

  const newest = posts[0]?.updated;
  const routes = [
    { path: '/', lastmod: newest },
    { path: '/dario/', lastmod: undefined },
    { path: '/blog/', lastmod: newest },
    ...posts.map((post) => ({ path: post.url, lastmod: post.updated })),
  ];
  await writeFile(path.join(dirs.dist, 'sitemap.xml'), sitemapXml(routes), 'utf8');
  await writeFile(
    path.join(dirs.dist, 'rss.xml'),
    rssXml(posts.slice(0, 20), new Date().toUTCString()),
    'utf8'
  );

  await cp(dirs.static, dirs.dist, { recursive: true });

  console.log(
    `Built ${posts.length} post${posts.length === 1 ? '' : 's'} + ${routes.length - posts.length} pages ` +
      `into dist/ in ${Date.now() - started}ms`
  );
}

build().catch((error) => {
  console.error(`\nBuild failed: ${error.message}\n`);
  process.exitCode = 1;
});
