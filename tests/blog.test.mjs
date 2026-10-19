import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { renderBlog } from '../assets/js/renderers/blog.js';

function createMount() {
  return {
    innerHTML: '',
    querySelector() { return null; },
    querySelectorAll() { return []; },
  };
}

test('Latest Post displays PaperBenchX with a link to the full article', async () => {
  const blog = JSON.parse(await readFile(new URL('../data/blog.json', import.meta.url), 'utf8'));
  const latestEl = createMount();

  await renderBlog(blog, { latestEl, archiveEl: null });

  assert.match(latestEl.innerHTML, />Latest Post<\/h2>/);
  assert.match(latestEl.innerHTML, /PaperBenchX: Can AI Reproduce Science Across Disciplines\?/);
  assert.match(latestEl.innerHTML, /href="https:\/\/unipat\.ai\/blog\/PaperBenchX"/);
  assert.match(latestEl.innerHTML, /Read the full post/);
  assert.doesNotMatch(latestEl.innerHTML, /The Next Step for Robot Foundation Models/);
});

test('Archive preserves the bilingual article at its existing anchor', async () => {
  const blog = JSON.parse(await readFile(new URL('../data/blog.json', import.meta.url), 'utf8'));
  const archivedEl = createMount();
  const archiveEl = createMount();
  archiveEl.querySelector = (selector) => {
    const marker = 'data-blog-archive-post="robot-foundation-models"';
    return selector === `[${marker}]` && archiveEl.innerHTML.includes(marker) ? archivedEl : null;
  };

  await renderBlog(blog, { latestEl: null, archiveEl });

  assert.match(archiveEl.innerHTML, /href="#robot-foundation-models"/);
  assert.match(archivedEl.innerHTML, /id="robot-foundation-models"/);
  assert.match(archivedEl.innerHTML, /The Next Step for Robot Foundation Models/);
  assert.match(archivedEl.innerHTML, /data-blog-lang="en"/);
  assert.match(archivedEl.innerHTML, /data-blog-lang="cn"/);
  assert.doesNotMatch(archivedEl.innerHTML, />Latest Post<\/h2>/);
});
