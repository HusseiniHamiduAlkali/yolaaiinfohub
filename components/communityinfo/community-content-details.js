(function () {
  'use strict';

  const article = document.getElementById('article');
  const state = document.getElementById('state');
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('slug');
  const backLink = document.querySelector('.back-link');
  const language = (typeof window.getAppLanguage === 'function' && window.getAppLanguage()) || 'en';
  const apiBase = typeof window.getApiBase === 'function' ? window.getApiBase() : (window.API_BASE || '');

  backLink.addEventListener('click', (event) => {
    if (window.history.length > 1) {
      event.preventDefault();
      window.history.back();
    }
  });

  function showState(title, message) {
    state.hidden = false;
    state.innerHTML = '';
    const heading = document.createElement('h1');
    const description = document.createElement('p');
    heading.textContent = title;
    description.textContent = message;
    state.append(heading, description);
  }

  function text(id, value) {
    document.getElementById(id).textContent = value || '';
  }

  function dateLabel(value, prefix) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return prefix + date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function safeLink(value) {
    const url = String(value || '').trim();
    if (!url) return '';
    if (/^(https?:\/\/|\/|\.\/|\.\.\/)/i.test(url)) return url;
    return /^[a-z][a-z0-9+.-]*:/i.test(url) ? '' : url;
  }

  function renderBody(value) {
    const body = document.getElementById('body');
    body.replaceChildren();
    String(value || '').split(/\n{2,}/).filter(Boolean).forEach((paragraph) => {
      const element = document.createElement('p');
      element.textContent = paragraph.trim();
      body.appendChild(element);
    });
  }

  function renderRecord(record) {
    document.title = (record.title || 'Community update') + ' | Yola AI Info Hub';
    text('content-type', record.contentType === 'announcement' ? 'Community announcement' : 'Community news');
    text('title', record.title || 'Community update');
    text('excerpt', record.excerpt || record.summary || '');
    text('published-date', dateLabel(record.publishedAt, 'Published: '));
    text('event-date', dateLabel(record.eventDate, 'Event: '));
    text('author', record.author ? 'By ' + record.author : '');
    text('source', record.source ? 'Source: ' + record.source : '');

    const location = record.location || {};
    text('location', [location.name, location.address, location.lga, location.state].filter(Boolean).join(', '));

    const image = record.image || {};
    const imageElement = document.getElementById('article-image');
    const imageUrl = safeLink(image.url);
    if (imageUrl) {
      imageElement.src = new URL(imageUrl, window.location.origin + '/').href;
      imageElement.alt = image.alt || record.title || '';
      imageElement.hidden = false;
      text('image-caption', [image.caption, image.credit ? 'Credit: ' + image.credit : ''].filter(Boolean).join(' · '));
    } else {
      imageElement.hidden = true;
      text('image-caption', '');
    }

    renderBody(record.body || record.excerpt || record.summary || '');
    const gallery = window.createCommunityImageGallery(record.gallery, safeLink);
    if (gallery) article.querySelector('.article-content').appendChild(gallery);

    const tags = Array.isArray(record.tags) ? record.tags.filter(Boolean) : [];
    const tagsSection = document.getElementById('tags-section');
    const tagsContainer = document.getElementById('tags');
    tagsContainer.replaceChildren();
    tags.forEach((value) => {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = value;
      tagsContainer.appendChild(tag);
    });
    tagsSection.hidden = !tags.length;

    const links = Array.isArray(record.links) ? record.links : [];
    const linksSection = document.getElementById('links-section');
    const linksContainer = document.getElementById('links');
    linksContainer.replaceChildren();
    links.forEach((link) => {
      const href = safeLink(link && link.url);
      if (!href) return;
      const anchor = document.createElement('a');
      anchor.href = href;
      anchor.textContent = (link.label || 'Read more') + ' →';
      if (/^https?:\/\//i.test(href)) {
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
      }
      linksContainer.appendChild(anchor);
    });
    linksSection.hidden = linksContainer.childElementCount === 0;

    state.hidden = true;
    article.hidden = false;
  }

  if (!slug) {
    showState('Community update not found', 'This link is missing the update identifier.');
    return;
  }

  fetch(apiBase.replace(/\/$/, '') + '/api/content/community/' + encodeURIComponent(slug) + '?language=' + encodeURIComponent(language), {
    credentials: 'include'
  })
    .then(async (response) => {
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Unable to load this community update.');
      if (!payload.item) throw new Error('This community update could not be found.');
      return payload.item;
    })
    .then(renderRecord)
    .catch((error) => {
      console.error('Community detail load error:', error);
      showState('Unable to load this community update', error.message);
    });
})();
