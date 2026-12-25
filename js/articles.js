// Articles page. To add one, copy a block below and fill it in. The newest goes on top with a wide picture, older ones become rows.
// Needed: title, url, venue, date (YYYY-MM-DD), minutes, abstract.
// Optional: keywords, authors (used in the citation, defaults to you), and a picture: either diagram (3 to 5 short steps, drawn for you) or image (a file path), with a caption.
const ARTICLES = [
  {
    title: 'Building AKTE: A Serverless AI Pipeline That Rewrites Documents to Match Your Knowledge Level',
    url: 'https://builder.aws.com/content/3Bq6zkjHYhSSsWM9pcQGHzbLWpb/building-akte-a-serverless-ai-pipeline-that-rewrites-documents-to-match-your-knowledge-level',
    venue: 'AWS Builder Center',
    date: '2026-04-03',
    minutes: 10,
    abstract: "We built AKTE for the AWS AI for Bharat Hackathon - a fully serverless system using Lambda, S3, DynamoDB, and Amazon Bedrock that detects a reader's knowledge level through a short quiz, then uses Claude Haiku 3.5 to rewrite any PDF into their personalised version.",
    keywords: ['AI for Bharat', 'Amazon Bedrock', 'Amazon DynamoDB', 'Amazon S3', 'AWS Lambda'],
    diagram: ['Upload PDF', 'OCR extraction', 'Level detection quiz', 'AI transform', 'Annotated study view'],
    caption: 'The path of a document through AKTE',
  },
];

(() => {
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
  const day = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const bibtex = a => {
    const by = a.authors || ['Sanmay Anand'], last = n => n.split(' ').pop(), flip = n => `${last(n)}, ${n.split(' ').slice(0, -1).join(' ')}`;
    const tex = s => s.replace(/[&%$#_]/g, '\\$&'), word = a.title.toLowerCase().match(/[a-z0-9]{4,}/)?.[0] || 'article';
    const month = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'][+a.date.slice(5, 7) - 1];
    return `@misc{${last(by[0]).toLowerCase()}${a.date.slice(0, 4)}${word},\n  author       = {${by.map(flip).join(' and ')}},\n  title        = {{${tex(a.title)}}},\n  howpublished = {${tex(a.venue)}},\n  month        = ${month},\n  year         = {${a.date.slice(0, 4)}},\n  url          = {${new URL(a.url, location.href).href}}\n}`;
  };
  const link = (a, text) => { const l = el('a', '', text); l.href = a.url; if (/^https?:/.test(a.url)) { l.target = '_blank'; l.rel = 'noopener'; } return l; };

  // The picture: a photo, or a sketch drawn from the step names.
  const NS = 'http://www.w3.org/2000/svg', arrow = () => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 48 20'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', 'M3 11c13-3 27-2 41-1M34 3c3 3 6 5 10 7-4 2-7 4-9 8'); s.append(p); return s; };
  const picture = (a, thumb) => {
    if (!a.image && !a.diagram) return null; const fig = el('figure', thumb ? 'pic thumb' : 'pic'); if (thumb) fig.setAttribute('aria-hidden', 'true');
    if (a.image) { const im = el('img'); im.src = a.image; im.alt = thumb ? '' : a.caption || a.title; fig.append(im);
      if (!thumb) im.addEventListener('load', () => fig.parentNode.classList.toggle('tall', im.naturalHeight > im.naturalWidth * .9)); // tall pictures sit beside the text
      return fig; }
    const flow = el('ol', 'flow', ...a.diagram.map((t, i) => { const li = el('li', '', el('span', '', t)); if (i) li.prepend(arrow()); return li; })); flow.style.setProperty('--n', a.diagram.length);
    const draw = el('div', 'draw'); if (a.caption) draw.append(el('figcaption', '', a.caption)); draw.append(flow); fig.append(draw); return fig;
  };

  const box = document.getElementById('list');
  [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date)).forEach((a, i) => {
    const time = el('time', '', day(a.date)), size = i ? 'btn small' : 'btn', read = link(a, 'Read article'), cite = el('button', size, 'Copy citation'), pic = picture(a, i > 0);
    time.dateTime = a.date; read.className = size + ' primary'; cite.dataset.copy = 'Citation copied'; cite.dataset.text = bibtex(a);
    const head = el('div', 'post-head', el('p', 'meta', time, ` · ${a.venue} · ${a.minutes} min read`), el('h2', '', link(a, a.title)));
    const body = el('div', 'post-body', el('p', '', a.abstract)); if (a.keywords?.length && !i) body.append(el('ul', 'tags', ...a.keywords.map(k => el('li', '', k)))); body.append(el('div', 'post-links', read, cite));
    box.append(el('article', i ? 'post' : 'post newest', ...(pic ? [pic] : []), head, body));
  });
})();
