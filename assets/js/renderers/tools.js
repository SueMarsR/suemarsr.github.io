function toolLink(tool, compact) {
  const url = new URL(tool.url);
  if (url.protocol !== 'https:') throw new Error('Tool links require HTTPS');

  const link = document.createElement('a');
  link.className = compact ? 'tool-shortcut' : 'tool-card';
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  const image = document.createElement('img');
  image.src = tool.image;
  image.alt = '';
  image.loading = 'lazy';

  const body = document.createElement('div');
  const title = document.createElement(compact ? 'h3' : 'h2');
  title.textContent = tool.name;
  body.append(title);
  if (!compact) {
    const description = document.createElement('p');
    description.textContent = tool.description;
    body.append(description);
  }
  const action = document.createElement('span');
  action.className = 'tool-action';
  action.textContent = tool.action;
  action.insertAdjacentHTML('beforeend', '<svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13 13 3M4 3h9v9"/></svg>');
  body.append(action);
  link.append(image, body);
  return link;
}

export function renderTools(tools, { listEl, shortcutsEl }) {
  listEl.replaceChildren(...tools.map((tool) => toolLink(tool, false)));
  shortcutsEl.replaceChildren(...tools.map((tool) => toolLink(tool, true)));
}
