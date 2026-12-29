import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { renderTools } from '../assets/js/renderers/tools.js';

const root = new URL('../', import.meta.url);
const tools = JSON.parse(await readFile(new URL('data/tools.json', root), 'utf8'));

test('tool entries point to the public apps and have local previews', async () => {
  const urls = new Map(tools.map(({ name, url }) => [name, url]));
  assert.equal(urls.size, tools.length);
  assert.equal(urls.get('Zf Studio'), 'https://suemarsr.github.io/zf-studio/');
  assert.equal(urls.get('Focal Stats'), 'https://suemarsr.github.io/focal-stats/');
  assert.equal(urls.get('VolleyFlow'), 'https://suemarsr.github.io/volleyflow/');

  for (const tool of tools) {
    assert.ok(tool.action.trim() && tool.description.trim());
    assert.match(tool.image, /^data\/images\/tools\//);
    assert.ok((await stat(new URL(tool.image, root))).isFile());
  }
});

test('the main navigation and the Home section link to the same Tools page', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  assert.match(html, /<nav\b[^>]*>[\s\S]*?href="#tools">Tools<\/a>[\s\S]*?<\/nav>/);
  assert.match(html, /id="home-tools"[\s\S]*?href="#tools"[\s\S]*?id="tool-shortcuts"/);
  assert.match(html, /id="tools" class="page"[\s\S]*?id="tools-list"/);
});

test('both layouts open the same apps and only the full cards include descriptions', (t) => {
  function element(tag) {
    return {
      tag, children: [],
      append(...items) { this.children.push(...items); },
      replaceChildren(...items) { this.children = items; },
      insertAdjacentHTML() {},
    };
  }
  const original = globalThis.document;
  t.after(() => {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  });
  globalThis.document = { createElement: element };
  const listEl = element('div');
  const shortcutsEl = element('div');

  renderTools(tools, { listEl, shortcutsEl });

  for (const mount of [listEl, shortcutsEl]) {
    assert.deepEqual(mount.children.map(a => a.href), tools.map(tool => tool.url));
    mount.children.forEach((link, i) => {
      assert.equal(link.tag, 'a');
      assert.equal(link.target, '_blank');
      assert.equal(link.rel, 'noopener noreferrer');
      const [image, body] = link.children;
      assert.equal(image.src, tools[i].image);
      assert.equal(body.children[0].textContent, tools[i].name);
      assert.equal(body.children.at(-1).textContent, tools[i].action);
      const description = body.children.find(el => el.tag === 'p');
      assert.equal(description?.textContent, mount === listEl ? tools[i].description : undefined);
    });
  }
});

test('a non-HTTPS destination cannot become an executable link', () => {
  const invalid = [{ ...tools[0], url: 'javascript:void(0)' }];
  assert.throws(() => renderTools(invalid, { listEl: {}, shortcutsEl: {} }), /HTTPS/);
});
