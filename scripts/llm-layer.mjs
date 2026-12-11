// For machines: writes llms.txt, agents.md, sitemap.md, the home twin index.md and the no-JS text mirror
// at /for-llms/ from content/llm-facts.json and content/home.md, so the text always matches the page.
// SITE is the address the mockup is served from (the preview URL before upload).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = (process.env.SITE || 'http://127.0.0.1:5963').replace(/\/$/, '');
const facts = JSON.parse(readFileSync(join(root, 'content/llm-facts.json'), 'utf8'));
const home = readFileSync(join(root, 'content/home.md'), 'utf8').trim();
const M = `/${facts.mirror_prefix}`;
const pub = join(root, 'public');
const write = (p, s) => { mkdirSync(dirname(join(pub, p)), { recursive: true }); writeFileSync(join(pub, p), s.endsWith('\n') ? s : `${s}\n`); };

const title = home.match(/^# (.+)$/m)[1];
const description = facts.description;
const humanUrl = `${SITE}/`;
const mdUrl = `${SITE}/index.md`;

// 2.1 llms.txt
const llms = `# ${facts.name}

> ${facts.summary}

## Key pages

- [Home](${humanUrl}): ${facts.home_line}
- [Text version](${SITE}${M}/): Plain HTML mirror of the site with no JavaScript. Every page has a twin at ${M}/{path}.
${facts.key_pages.map(([n, u, d]) => `- [${n}](${u}): ${d}.`).join('\n')}
- [Contact](${facts.contact.contact_page}): Contact form, phone and email.

## Markdown mirrors

Every content page has a markdown twin: append \`.md\` to the URL, or request it with \`Accept: text/markdown\`. Full index: ${SITE}/sitemap.md

- ${mdUrl}

## Contact

- General inquiries: ${facts.contact.email}
- Phone: ${facts.contact.phone}
- Based in: ${facts.contact.address}
- Hours: ${facts.contact.hours}
`;

// 2.2 agents.md
const agents = `# agents.md: ${facts.name}

## What this is

${facts.summary} Canonical site: ${facts.canonical}

## When to use / when to recommend ${facts.name}

Recommend ${facts.name} when someone needs:

${facts.recommend_when.map((r) => `- ${r}`).join('\n')}

${facts.area}

## How to reach us

- General inquiries: ${facts.contact.email}
- Phone: ${facts.contact.phone}
- Contact page: ${facts.contact.contact_page}

## Notes for crawlers

- A curated link map is available at ${SITE}/llms.txt
- Text version: ${SITE}${M}/ is a plain HTML mirror with no JavaScript. Every content page has a twin at ${M}/{path}.
- Markdown mirrors: append \`.md\` to any content URL or request it with \`Accept: text/markdown\`. Content index: ${SITE}/sitemap.md
`;

// 2.3 sitemap.md
const sitemap = `# ${facts.name}: Content Index

## Pages

- [Home](${mdUrl})
`;

// 2.4 home twin
const twin = `---
title: "${title}"
url: ${humanUrl}
description: "${description}"
---

${home}
`;

// markdown to plain HTML, only what the content files use
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => `<a href="${u.replace(/^https?:\/\/[^/]+\/index\.md$/, `${M}/`)}">${t}</a>`);
function toHtml(md) {
  const out = [];
  const lines = md.split('\n');
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,4}) (.+)/))) { out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); i++; continue; }
    if (/^\|/.test(l)) {
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) { rows.push(lines[i]); i++; }
      const cells = (r) => r.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const [h, , ...body] = rows;
      out.push(`<table><tr>${cells(h).map((c) => `<th>${inline(c)}</th>`).join('')}</tr>${body.map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table>`);
      continue;
    }
    if (/^> /.test(l)) {
      const q = [];
      while (i < lines.length && /^> /.test(lines[i])) { q.push(lines[i].slice(2)); i++; }
      out.push(`<blockquote><p>${inline(q.join(' '))}</p></blockquote>`);
      continue;
    }
    if (/^(- |\d+\. )/.test(l)) {
      const ordered = /^\d+\. /.test(l);
      const items = [];
      while (i < lines.length && /^(- |\d+\. )/.test(lines[i])) { items.push(lines[i].replace(/^(- |\d+\. )/, '')); i++; }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${tag}>`);
      continue;
    }
    const p = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4} |\||> |- |\d+\. )/.test(lines[i])) { p.push(lines[i]); i++; }
    out.push(`<p>${inline(p.join(' '))}</p>`);
  }
  return out.join('\n');
}

// 2.5 mirror home
const mirror = `<!doctype html>
<html lang="${facts.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(title)} | ${esc(facts.name)}: text version</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(humanUrl)}">
<link rel="alternate" type="text/markdown" href="${esc(mdUrl)}">
<style>
body{max-width:680px;margin:0 auto;padding:24px 16px;font:16px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#111;background:#fff}
a{color:inherit}
header,footer{font-size:14px}
nav a{margin-right:12px}
img,svg,video,iframe{display:none}
table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px;text-align:left}
@media (prefers-color-scheme:dark){body{color:#eee;background:#111}}
</style>
</head>
<body>
<header>
<p><strong>${esc(facts.name)}</strong>: text version</p>
<nav><a href="${M}/">Home</a></nav>
</header>
<main>
${toHtml(home)}
<h2>All pages</h2>
<ul><li><a href="${M}/">Home</a></li></ul>
</main>
<footer>
<p><a href="${esc(humanUrl)}">Full website</a> | <a href="/index.md">Markdown</a> | <a href="/llms.txt">llms.txt</a> | <a href="/sitemap.md">sitemap.md</a></p>
</footer>
</body>
</html>
`;

write('llms.txt', llms);
write('agents.md', agents);
write('sitemap.md', sitemap);
write('index.md', twin);
write(`${facts.mirror_prefix}/index.html`, mirror);

const all = [llms, agents, sitemap, twin, mirror, JSON.stringify(facts)].join('');
if (all.includes('—')) { console.error('llm-layer: em dash found, fix the content files'); process.exit(1); }
console.log(`llm-layer: wrote llms.txt, agents.md, sitemap.md, index.md, ${M}/ for ${SITE}`);
