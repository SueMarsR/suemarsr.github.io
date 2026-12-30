import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import {
  bindPublicationCopyButtons,
  renderFullPublications,
  renderRecentPublications,
} from '../assets/js/renderers/publications.js';

test('renderFullPublications adds a BibTeX copy button when publication has bibtex', () => {
  const mountEl = { innerHTML: '' };
  const bibtex = '@inproceedings{ma2026example,\n  title={Example Paper}\n}';

  renderFullPublications([{
    title: 'Example Paper',
    authors: [{ name: 'Tianyi Ma', isMe: true }],
    venue: 'ExampleConf 2026',
    image: '',
    links: { pdf: 'https://example.com/paper.pdf' },
    bibtex,
  }], mountEl);

  assert.match(mountEl.innerHTML, /data-bibtex-copy/);
  assert.match(mountEl.innerHTML, /Copy BibTeX/);
  assert.match(mountEl.innerHTML, new RegExp(encodeURIComponent(bibtex).replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('bindPublicationCopyButtons copies BibTeX and shows copied feedback', async () => {
  const listeners = new Map();
  const button = {
    dataset: {
      bibtex: encodeURIComponent('@article{ma2026example}'),
    },
    disabled: false,
    innerHTML: 'Copy BibTeX',
    classList: {
      add() {},
      remove() {},
    },
    addEventListener(name, listener) {
      listeners.set(name, listener);
    },
  };
  const root = {
    querySelectorAll(selector) {
      return selector === '[data-bibtex-copy]' ? [button] : [];
    },
  };
  const writes = [];
  const clipboard = {
    async writeText(value) {
      writes.push(value);
    },
  };

  bindPublicationCopyButtons(root, clipboard, { resetDelayMs: 0 });
  await listeners.get('click')();

  assert.deepEqual(writes, ['@article{ma2026example}']);
  assert.match(button.innerHTML, /Copied/);
});

test('every publication includes BibTeX data', async () => {
  const publications = JSON.parse(await readFile(new URL('../data/publications.json', import.meta.url), 'utf8'));

  assert.ok(publications.length > 0);
  publications.forEach((pub) => {
    assert.equal(typeof pub.bibtex, 'string', `${pub.title} is missing bibtex`);
    assert.match(pub.bibtex, /^@\w+\{/);
  });
});

test('SaaS-Bench marks its first three authors as equal contributors', async () => {
  const publications = JSON.parse(await readFile(new URL('../data/publications.json', import.meta.url), 'utf8'));
  const saasBench = publications.find((pub) => pub.title.startsWith('SaaS-Bench:'));

  assert.equal(saasBench.title, 'SaaS-Bench: Can Computer-Use Agents Leverage Real-World SaaS to Solve Professional Workflows?');
  assert.equal(saasBench.venue, 'NeurIPS 2026 ED Track (Poster)');
  assert.deepEqual(
    saasBench.authors.slice(0, 3).map(({ name, equalContrib }) => ({ name, equalContrib })),
    [
      { name: 'Kean Shi', equalContrib: true },
      { name: 'Zihang Li', equalContrib: true },
      { name: 'Tianyi Ma', equalContrib: true },
    ],
  );
});

test('recent publications foreground ScienceVision and Meta-Ctrl', async () => {
  const publications = JSON.parse(await readFile(new URL('../data/publications.json', import.meta.url), 'utf8'));
  const mountEl = { innerHTML: '' };

  renderRecentPublications(publications, mountEl, 2);

  assert.match(mountEl.innerHTML, /ScienceVision: Can AI Observe and Reason Like a Scientist\?/);
  assert.match(mountEl.innerHTML, /<span class="author-me">Tianyi Ma\*<\/span>, Jing Gu\*/);
  assert.match(mountEl.innerHTML, /Meta-Ctrl: Guaranteed Plan Generation by Decoupling Syntactic and Semantic Constraints/);
  assert.match(mountEl.innerHTML, /CoRL 2026 \(Spotlight\)/);
  assert.doesNotMatch(mountEl.innerHTML, /SaaS-Bench|CLAMP/);
});

test('ScienceVision shares its cover and resources with the highlight and credits both first authors', async () => {
  const [pub] = JSON.parse(await readFile(new URL('../data/publications.json', import.meta.url), 'utf8'));
  const highlights = JSON.parse(await readFile(new URL('../data/featured-research.json', import.meta.url), 'utf8'));
  const highlight = highlights.find(project => project.name === 'ScienceVision');

  assert.equal(pub.title, 'ScienceVision: Can AI Observe and Reason Like a Scientist?');
  assert.deepEqual(pub.authors.filter(a => a.equalContrib).map(a => a.name), ['Tianyi Ma', 'Jing Gu']);
  assert.equal(pub.authors[0].isMe, true);
  assert.equal(pub.image, highlight.image);
  const svg = await readFile(new URL('../' + pub.image, import.meta.url), 'utf8');
  assert.match(svg, /viewBox="0 0 256 256"/);
  assert.match(svg, />ScienceVision<\/text>/);
  assert.deepEqual(Object.values(pub.links).sort(), highlight.links.map(link => link.url).sort());
  assert.ok(pub.bibtex.includes('author={' + pub.authors.map(a => a.name).join(' and ') + '}'));
  assert.match(pub.bibtex, /eprint=\{2611\.04087\}/);
});

test('Meta-Ctrl publication matches its canonical paper record', async () => {
  const publications = JSON.parse(await readFile(new URL('../data/publications.json', import.meta.url), 'utf8'));
  const metaCtrl = publications.find((pub) => pub.title.startsWith('Meta-Ctrl:'));

  assert.ok(metaCtrl, 'Meta-Ctrl publication is missing');
  assert.equal(metaCtrl.venue, 'CoRL 2026 (Spotlight)');
  assert.deepEqual(
    metaCtrl.authors.map(({ name, equalContrib, isMe }) => ({ name, equalContrib, isMe })),
    [
      { name: 'Gwen Yidou-Weng', equalContrib: true, isMe: undefined },
      { name: 'Edward Sun', equalContrib: true, isMe: undefined },
      { name: 'Tianyi Ma', equalContrib: undefined, isMe: true },
      { name: 'Metin Alp Dogan', equalContrib: undefined, isMe: undefined },
      { name: 'Benjie Wang', equalContrib: undefined, isMe: undefined },
      { name: 'Allen Peng', equalContrib: undefined, isMe: undefined },
      { name: 'Guy Van den Broeck', equalContrib: undefined, isMe: undefined },
      { name: 'Yuchen Cui', equalContrib: undefined, isMe: undefined },
    ],
  );
  assert.deepEqual(metaCtrl.links, {
    pdf: 'https://arxiv.org/abs/2608.22149',
    project: 'https://meta-ctrlg.github.io/',
  });
  assert.match(metaCtrl.bibtex, /^@inproceedings\{YidouWengCoRL26,/);
  assert.match(metaCtrl.bibtex, /Proceedings of the 10th Annual Conference on Robot Learning \(CoRL\)/);
});

test('Meta-Ctrl uses a square SVG cover consistent with the publication series', async () => {
  const publications = JSON.parse(await readFile(new URL('../data/publications.json', import.meta.url), 'utf8'));
  const metaCtrl = publications.find((pub) => pub.title.startsWith('Meta-Ctrl:'));

  assert.equal(metaCtrl.image, 'data/images/pub/publication-Meta-Ctrl.svg');

  const svg = await readFile(new URL('../data/images/pub/publication-Meta-Ctrl.svg', import.meta.url), 'utf8');
  assert.match(svg, /viewBox="0 0 256 256"/);
  assert.match(svg, /width="256" height="256"/);
  assert.match(svg, />Meta-Ctrl<\/text>/);
});

test('recent publication title prefers the project page over the paper link', () => {
  const mountEl = { innerHTML: '' };

  renderRecentPublications([{
    title: 'Project First',
    authors: [],
    venue: 'ExampleConf 2026',
    image: '',
    links: {
      project: 'https://example.com/project',
      pdf: 'https://example.com/paper',
    },
  }], mountEl, 1);

  assert.match(
    mountEl.innerHTML,
    /<a href="https:\/\/example\.com\/project" target="_blank" rel="noopener noreferrer" class="hover-highlight">Project First<\/a>/,
  );
  assert.doesNotMatch(mountEl.innerHTML, /href="https:\/\/example\.com\/paper"/);
});

test('recent publication title falls back to the paper link', () => {
  const mountEl = { innerHTML: '' };

  renderRecentPublications([{
    title: 'Paper Fallback',
    authors: [],
    venue: 'ExampleConf 2026',
    image: '',
    links: { pdf: 'https://example.com/paper' },
  }], mountEl, 1);

  assert.match(
    mountEl.innerHTML,
    /<a href="https:\/\/example\.com\/paper" target="_blank" rel="noopener noreferrer" class="hover-highlight">Paper Fallback<\/a>/,
  );
});

test('recent publication title stays plain when no destination exists', () => {
  const mountEl = { innerHTML: '' };

  renderRecentPublications([{
    title: 'No Destination',
    authors: [],
    venue: 'ExampleConf 2026',
    image: '',
    links: {},
  }], mountEl, 1);

  assert.match(mountEl.innerHTML, /<h3 class="font-semibold text-blue-700">No Destination<\/h3>/);
  assert.doesNotMatch(mountEl.innerHTML, /<a[^>]*>No Destination<\/a>/);
});

test('MMGR and CLAMP publication records match their canonical sources', async () => {
  const publications = JSON.parse(await readFile(new URL('../data/publications.json', import.meta.url), 'utf8'));
  const clamp = publications.find((pub) => pub.title.startsWith('CLAMP:'));
  const mmgr = publications.find((pub) => pub.title.startsWith('MMGR:'));

  assert.ok(clamp, 'CLAMP publication is missing');
  assert.equal(clamp.venue, 'EMNLP 2026 Findings');
  assert.deepEqual(clamp.authors.map(({ name }) => name), ['Tianyi Ma', 'Parisa Kordjamshidi']);
  assert.equal(clamp.links.pdf, 'https://arxiv.org/abs/2609.08602');
  assert.equal(clamp.links.project, 'https://suemarsr.github.io/CLAMP/');
  assert.equal(clamp.links.code, 'https://github.com/HLR/CLAMP');
  assert.match(clamp.bibtex, /Findings of the Association for Computational Linguistics: EMNLP 2026/);

  assert.equal(mmgr.venue, 'EMNLP 2026 Main Conference');
  assert.deepEqual(
    mmgr.authors.map(({ name }) => name),
    [
      'Zefan Cai',
      'Haoyi Qiu',
      'Tianyi Ma',
      'Haozhe Zhao',
      'Gengze Zhou',
      'Kung-Hsiang Huang',
      'Parisa Kordjamshidi',
      'Minjia Zhang',
      'Wen Xiao',
      'Jiuxiang Gu',
      'Nanyun Peng',
      'Junjie Hu',
    ],
  );
  assert.match(mmgr.bibtex, /Proceedings of the 2026 Conference on Empirical Methods in Natural Language Processing/);
});

test('CLAMP uses a square SVG cover consistent with the publication series', async () => {
  const publications = JSON.parse(await readFile(new URL('../data/publications.json', import.meta.url), 'utf8'));
  const clamp = publications.find((pub) => pub.title.startsWith('CLAMP:'));

  assert.equal(clamp.image, 'data/images/pub/publication-CLAMP.svg');

  const svg = await readFile(new URL('../data/images/pub/publication-CLAMP.svg', import.meta.url), 'utf8');
  assert.match(svg, /viewBox="0 0 256 256"/);
  assert.match(svg, /width="256" height="256"/);
  assert.match(svg, /fill="#153F36"/);
  assert.match(svg, />CLAMP<\/text>/);
});
