import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = path.join(root, 'dist');
const baseUrl = 'https://dariomarcelino.com';
const personId = `${baseUrl}/dario/#person`;
const errors = [];
const fail = (message) => errors.push(message);
const validDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
};
const decodeXml = (value) => value.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, (entity) => {
  if (entity === '&amp;') return '&';
  if (entity === '&lt;') return '<';
  if (entity === '&gt;') return '>';
  if (entity === '&quot;') return '"';
  if (entity === '&apos;') return "'";
  return String.fromCodePoint(entity[2].toLowerCase() === 'x' ? parseInt(entity.slice(3, -1), 16) : parseInt(entity.slice(2, -1), 10));
});
const field = (item, name) => item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? '';

const files = await readdir(dist, { recursive: true });
const htmlFiles = files.filter((file) => file.endsWith('.html')).sort();
const routeForFile = (file) => file === 'index.html' ? '/' : `/${file.slice(0, -'/index.html'.length)}/`;
const routes = htmlFiles.filter((file) => file !== '404.html').map(routeForFile);
const postMetadata = [];
const expectedTypes = (file) => file === 'index.html' ? ['WebSite', 'Person'] : file === 'dario/index.html' ? ['ProfilePage', 'Person'] : file === 'blog/index.html' ? ['Blog', 'Person'] : ['BlogPosting', 'Person'];

for (const file of htmlFiles) {
  const html = await readFile(path.join(dist, file), 'utf8');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const jsonScripts = scripts.filter(([, attrs]) => /\btype=["']application\/ld\+json["']/i.test(attrs));
  if (file === '404.html') {
    if (scripts.length) fail(`${file}: 404 must not contain scripts`);
  } else if (jsonScripts.length !== 1 || scripts.length !== 1) {
    fail(`${file}: expected exactly one JSON-LD script and no executable scripts`);
  }
  if (file !== '404.html' && !html.includes('<link rel="canonical"')) fail(`${file}: missing canonical link`);
  if (!jsonScripts.length) continue;
  try {
    if (jsonScripts[0][2].includes('<') || jsonScripts[0][2].includes('\u2028') || jsonScripts[0][2].includes('\u2029')) fail(`${file}: JSON-LD contains unescaped script-breaking characters`);
    const jsonLd = JSON.parse(jsonScripts[0][2]);
    if (jsonLd['@context'] !== 'https://schema.org' || !Array.isArray(jsonLd['@graph'])) throw new Error('expected Schema.org @graph');
    const entities = jsonLd['@graph'];
    for (const type of expectedTypes(file)) if (!entities.some((entity) => entity['@type'] === type)) fail(`${file}: missing ${type} entity`);
    const person = entities.find((entity) => entity['@type'] === 'Person');
    if (!person || person['@id'] !== personId) fail(`${file}: invalid stable Person entity`);
    const primary = entities.find((entity) => entity['@type'] === expectedTypes(file)[0]);
    const expectedReference = file === 'index.html' ? primary?.author : file === 'dario/index.html' ? primary?.mainEntity : primary?.author;
    if (expectedReference?.['@id'] !== personId) fail(`${file}: primary entity has no Person reference`);
    if (primary?.['@type'] === 'BlogPosting') {
      if (!validDate(primary.datePublished) || !validDate(primary.dateModified)) fail(`${file}: BlogPosting has invalid dates`);
      postMetadata.push({ route: routeForFile(file), datePublished: primary.datePublished, dateModified: primary.dateModified });
    }
  } catch (error) { fail(`${file}: invalid JSON-LD (${error.message})`); }
}

const sitemap = await readFile(path.join(dist, 'sitemap.xml'), 'utf8');
if (!sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>') || !sitemap.endsWith('</urlset>\n')) fail('sitemap.xml: malformed document wrapper');
if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(sitemap)) fail('sitemap.xml: invalid XML entity');
const sitemapUrls = [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?\s*<\/url>/g)];
if ((sitemap.match(/<url>/g) ?? []).length !== sitemapUrls.length) fail('sitemap.xml: malformed or unparsed url entry');
if (sitemapUrls.length !== routes.length || new Set(sitemapUrls.map(([, url]) => url)).size !== routes.length) fail('sitemap.xml: invalid or duplicate route inventory');
for (const [, url, lastmod] of sitemapUrls) {
  if (!url.startsWith(`${baseUrl}/`)) fail(`sitemap.xml: non-absolute URL ${url}`);
  if (lastmod && !validDate(lastmod)) fail(`sitemap.xml: invalid lastmod ${lastmod}`);
}
if (sitemapUrls.some(([, url]) => !routes.includes(new URL(url).pathname))) fail('sitemap.xml: route inventory does not match generated pages');

const rss = await readFile(path.join(dist, 'rss.xml'), 'utf8');
if (!rss.startsWith('<?xml version="1.0" encoding="UTF-8"?>') || !rss.includes('<rss ') || !rss.includes('</rss>')) fail('rss.xml: malformed document wrapper');
if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(rss)) fail('rss.xml: invalid XML entity');
for (const namespace of ['xmlns:content=', 'xmlns:dc=', 'xmlns:dcterms=']) if (!rss.includes(namespace)) fail(`rss.xml: missing ${namespace} namespace`);
const items = [...rss.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => item);
const sortedPosts = postMetadata.sort((a, b) => b.datePublished.localeCompare(a.datePublished) || a.route.localeCompare(b.route));
const expectedItems = sortedPosts.slice(0, 20);
if (items.length !== expectedItems.length) fail('rss.xml: item inventory does not match published posts');
const rssUrls = [];
for (const item of items) {
  const link = decodeXml(field(item, 'link'));
  const route = new URL(link).pathname;
  const expectedPost = sortedPosts.find((post) => post.route === route);
  const pubDate = field(item, 'pubDate');
  const modified = field(item, 'dcterms:modified');
  rssUrls.push(route);
  if (!link.startsWith(`${baseUrl}/`)) fail(`rss.xml: non-absolute item URL ${link}`);
  if (!field(item, 'title') || !field(item, 'dc:creator') || !field(item, 'content:encoded')) fail('rss.xml: item missing required metadata');
  if (!expectedPost || pubDate !== new Date(`${expectedPost.datePublished}T00:00:00Z`).toUTCString()) fail(`rss.xml: publication date does not match JSON-LD for ${route}`);
  if (!expectedPost || modified !== expectedPost.dateModified) fail(`rss.xml: modified date does not match JSON-LD for ${route}`);
  if (!validDate(modified)) fail(`rss.xml: invalid modified date ${modified}`);
  const categories = [...item.matchAll(/<category>([\s\S]*?)<\/category>/g)];
  if ((item.match(/<category>/g) ?? []).length !== categories.length || categories.some(([, category]) => !decodeXml(category).trim())) fail('rss.xml: malformed or empty category');
}
const expectedUrls = new Set(expectedItems.map((post) => post.route));
if (new Set(rssUrls).size !== rssUrls.length || rssUrls.some((url) => !expectedUrls.has(url)) || rssUrls.length !== expectedUrls.size) fail('rss.xml: item route inventory mismatch');

const robots = await readFile(path.join(dist, 'robots.txt'), 'utf8');
const groups = robots.split(/\n\s*\n/).map((group) => group.split('\n').map((line) => line.trim()).filter((line) => line && !line.startsWith('#')));
const robotGroup = (agent) => groups.find((lines) => lines.includes(`User-agent: ${agent}`));
for (const bot of ['OAI-SearchBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot']) if (!robotGroup(bot)?.includes('Allow: /')) fail(`robots.txt: ${bot} must be allowed in its group`);
for (const bot of ['GPTBot', 'ClaudeBot', 'Google-Extended']) if (!robotGroup(bot)?.includes('Disallow: /')) fail(`robots.txt: ${bot} must be disallowed in its group`);
if (!robots.includes('User-agent: *') || !robots.includes('Sitemap: https://dariomarcelino.com/sitemap.xml')) fail('robots.txt: missing generic access or sitemap');

if (errors.length) {
  console.error(errors.map((error) => `- ${error}`).join('\n'));
  process.exitCode = 1;
} else console.log(`Validated ${htmlFiles.length} HTML files, ${routes.length} sitemap routes and ${items.length} RSS items`);
