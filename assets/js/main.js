import { loadJSON } from './data-loader.js';
import { renderProfile } from './renderers/profile.js';
import { renderNews } from './renderers/news.js';
import { renderFullPublications, renderRecentPublications } from './renderers/publications.js';
import { renderExperience } from './renderers/experience.js';
import { renderBlog } from './renderers/blog.js';
import { createPhotoGallery } from './renderers/photography.js';
import { renderFeaturedResearch } from './renderers/featured-research.js';
import { renderTools } from './renderers/tools.js';

const DATA = {
  profile:      'data/profile.json',
  news:         'data/news.json',
  publications: 'data/publications.json',
  experience:   'data/experience.json',
  blog:         'data/blog.json',
  photography:  'data/photography.json',
  featuredResearch: 'data/featured-research.json',
  tools:        'data/tools.json',
};

function $(sel, root = document) { return root.querySelector(sel); }
function $$(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

function initNavigation() {
  const pages = $$('.page');
  const links = $$('.nav-link');

  function showPage() {
    const target = document.getElementById(location.hash.slice(1) || 'home');
    const page = target?.closest('.page');
    if (!page) return;

    pages.forEach((p) => p.classList.toggle('active', p === page));
    links.forEach((link) => {
      const current = link.hash === '#' + page.id;
      link.classList.toggle('active', current);
      if (current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    if (page === target) window.scrollTo({ top: 0, behavior: 'instant' });
    else target.scrollIntoView();
  }

  window.addEventListener('hashchange', showPage);
  showPage();
  return showPage;
}

async function initTools() {
  const listEl = $('#tools-list');
  try {
    const tools = await loadJSON(DATA.tools);
    renderTools(tools, { listEl, shortcutsEl: $('#tool-shortcuts') });
    $('#home-tools').hidden = false;
  } catch (err) {
    console.error('Tools failed to load:', err);
    listEl.textContent = 'Could not load the tools. Please refresh to try again.';
  }
}

async function init() {
  const showPage = initNavigation();
  initTools();

  // Load all data in parallel
  const [profile, news, publications, experience, blog, photography, featuredResearch] = await Promise.all([
    loadJSON(DATA.profile),
    loadJSON(DATA.news),
    loadJSON(DATA.publications),
    loadJSON(DATA.experience),
    loadJSON(DATA.blog),
    loadJSON(DATA.photography),
    loadJSON(DATA.featuredResearch),
  ]);

  renderProfile(profile, {
    headerEl: $('#profile-header'),
    aboutEl:  $('#about-section'),
    navLogoEl: $('#nav-logo'),
    footerEl: $('#footer'),
  });

  renderFeaturedResearch(featuredResearch, $('#featured-research-list'));

  renderNews(news, $('#news-section'), 5);

  renderFullPublications(publications, $('#publications-list'));
  renderRecentPublications(publications, $('#recent-publications-list'), 2);

  renderExperience(experience, $('#experience-section'));

  await renderBlog(blog, {
    latestEl:  $('#blog-latest'),
    archiveEl: $('#blog-archive'),
  });
  // An archived article's anchor only exists after its Markdown loads.
  if (location.hash && document.getElementById(location.hash.slice(1))?.closest('#blog-archive')) {
    showPage();
  }

  createPhotoGallery(photography, {
    galleryEl: $('#gallery-image-container'),
    aboutEl:   $('#photography-about'),
    prevBtn:   $('#gallery-prev'),
    nextBtn:   $('#gallery-next'),
  });

  // Re-create lucide icons after dynamic content lands
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  init().catch((err) => {
    console.error('Site init failed:', err);
    const main = document.querySelector('main');
    if (main) {
      main.insertAdjacentHTML('afterbegin',
        `<div class="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-4">
           Failed to load site content: ${err.message}
         </div>`);
    }
  });
});
