(function () {
  'use strict';

  const state = { records: [], selected: null, filterCategory: 'all' };

  const categoryDetailTemplates = {
    'community-announcements': { announcement: { priority: '', issuingDepartment: '', reference: '', validFrom: '', validTo: '', affectedAreas: [], verified: false, keyPoints: [], actions: [], attachments: [], contactPoints: [] } },
    'top-stories': { news: { section: '', kicker: '', updatedAt: '', takeaways: [], readMinutes: null, views: null, likes: null, authorDesk: '', authorAvatar: '', authorBio: '', authorBeat: '', authorEmail: '', authorSocial: '' } },
    'community-organisations': { organization: { acronym: '', type: '', foundedYear: null, registration: '', mission: '', about: [], focus: [], leaders: [], impact: [], hours: '' } },
    'activities-programs': { program: { type: '', host: '', lead: '', startDate: '', duration: '', schedule: '', venue: '', fee: '', ageRange: '', seats: null, filled: null, curriculum: [], eligibility: [], mentors: [] } },
    'health-services': { health: { providerType: '', services: [], hours: '', emergencyPhone: '', eligibility: '', facilities: [] } },
    'radio-tv-stations': { station: { stationType: '', establishedYear: null, tagline: '', frequencies: [], schedule: [], presenters: [], coverage: [], contactLines: [] } },
    events: { event: { type: '', startDate: '', endDate: '', durationDays: null, venue: '', price: '', host: '', agenda: [], speakers: [], faq: [] } },
    'sustainable-initiatives': { initiative: { type: '', lead: '', sdgs: [], progress: null, kpis: [], targets: [], phases: [], partners: [], beforeImage: '', afterImage: '' } }
  };

  function updateCategoryDetailsHint(clearMismatchedDetails = false) {
    const category = document.getElementById('category').value;
    const template = categoryDetailTemplates[category];
    const detailsInput = document.getElementById('category-details');
    if (clearMismatchedDetails && detailsInput.value.trim()) {
      try {
        const current = JSON.parse(detailsInput.value);
        const expectedGroup = template && Object.keys(template)[0];
        if (!expectedGroup || Object.keys(current).some(key => key !== expectedGroup)) {
          detailsInput.value = '';
        }
      } catch (error) {
        // Keep invalid text so the save handler can report the JSON error.
      }
    }
    detailsInput.placeholder = template
      ? JSON.stringify(template, null, 2)
      : 'Choose a category to see its database field names.';
  }

  function contentTypeForCategory(category) {
    if (category === 'community-announcements') return 'announcement';
    if (category === 'top-stories') return 'news';
    return 'bulletin';
  }

  function categoryLabel(category) {
    const option = Array.from(document.getElementById('category').options)
      .find(item => item.value === category);
    return option ? option.textContent : category;
  }

  function apiBase() {
    return typeof window.getApiBase === 'function' ? window.getApiBase() : (window.API_BASE || 'http://localhost:4000');
  }

  function status(message, type) {
    const node = document.getElementById('status');
    if (!node) return;
    node.textContent = message;
    node.className = 'status ' + (type || 'info');
  }

  function request(url, options = {}) {
    return fetch(apiBase() + url, Object.assign({
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' }
    }, options)).then(async (response) => {
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Request failed');
      return payload;
    });
  }

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char]));
  }

  function setValue(id, value) {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') {
      el.checked = Boolean(value);
      return;
    }
    if (el.type === 'datetime-local') {
      if (!value) {
        el.value = '';
        return;
      }
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        el.value = '';
        return;
      }
      const offset = date.getTimezoneOffset() * 60000;
      el.value = new Date(date.getTime() - offset).toISOString().slice(0, 16);
      return;
    }
    el.value = value || '';
  }

  function formPayload() {
    const rawLinks = (() => {
      const value = document.getElementById('links').value.trim();
      if (!value) return [];
      try {
        return JSON.parse(value);
      } catch (error) {
        throw new Error('Related links must be valid JSON.');
      }
    })();
    const details = (() => {
      const value = document.getElementById('category-details').value.trim();
      if (!value) return {};
      let parsed;
      try {
        parsed = JSON.parse(value);
      } catch (error) {
        throw new Error('Category-specific details must be valid JSON.');
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Category-specific details must be a JSON object.');
      }
      return parsed;
    })();

    const title = document.getElementById('title').value.trim();
    const excerpt = document.getElementById('excerpt').value.trim();
    const body = document.getElementById('body').value.trim();
    const tags = (document.getElementById('tags').value || '').split(',').map(item => item.trim()).filter(Boolean);
    const audience = (document.getElementById('audience').value || '').split(',').map(item => item.trim()).filter(Boolean);

    const category = document.getElementById('category').value;
    return {
      contentType: contentTypeForCategory(category),
      category,
      slug: document.getElementById('slug').value.trim(),
      title: { en: title },
      excerpt: { en: excerpt },
      summary: { en: excerpt },
      body: { en: body },
      image: {
        url: document.getElementById('image-url').value.trim(),
        alt: document.getElementById('image-alt').value.trim(),
        caption: { en: document.getElementById('image-caption').value.trim() },
        credit: document.getElementById('image-credit').value.trim()
      },
      source: document.getElementById('source').value.trim(),
      author: document.getElementById('author').value.trim(),
      tags,
      audience,
      featured: document.getElementById('featured').checked,
      headline: document.getElementById('headline').checked,
      publishedAt: document.getElementById('published-at').value || new Date().toISOString(),
      eventDate: document.getElementById('event-date').value || undefined,
      status: document.getElementById('record-status').value,
      published: document.getElementById('record-status').value === 'published',
      location: {
        name: document.getElementById('location-name').value.trim(),
        address: document.getElementById('location-address').value.trim(),
        state: document.getElementById('location-state').value.trim(),
        lga: document.getElementById('location-lga').value.trim(),
        latitude: document.getElementById('location-latitude').value ? Number(document.getElementById('location-latitude').value) : null,
        longitude: document.getElementById('location-longitude').value ? Number(document.getElementById('location-longitude').value) : null
      },
      contact: {
        phone: document.getElementById('contact-phone').value.trim(),
        email: document.getElementById('contact-email').value.trim(),
        website: document.getElementById('contact-website').value.trim()
      },
      details,
      links: Array.isArray(rawLinks) ? rawLinks.map(item => ({ label: String(item.label || ''), url: String(item.url || '') })).filter(link => link.label || link.url) : []
    };
  }

  function renderRecords() {
    const records = state.filterCategory === 'all'
      ? state.records
      : state.records.filter(record => record.category === state.filterCategory);
    if (!records.length) {
      document.getElementById('records').innerHTML = state.records.length
        ? '<p class="muted">No records in this category yet.</p>'
        : '<p class="muted">No community records yet.</p>';
      return;
    }

    document.getElementById('records').innerHTML = records.map((record) => {
      const active = state.selected && state.selected.id === record.id ? 'active' : '';
      return '<button class="record ' + active + '" type="button" data-id="' + escapeHtml(record.id) + '"><strong>' + escapeHtml(record.title || record.slug) + '</strong><span>' + escapeHtml(categoryLabel(record.category)) + ' · ' + escapeHtml(record.status || 'draft') + '</span></button>';
    }).join('');

    document.querySelectorAll('.record').forEach((button) => {
      button.addEventListener('click', () => {
        const id = button.dataset.id;
        const selected = state.records.find(item => item.id === id);
        if (!selected) return;
        state.selected = selected;
        fillForm(selected);
        renderRecords();
      });
    });
  }

  function clearForm() {
    state.selected = null;
    document.getElementById('community-form').reset();
    document.getElementById('record-id').value = '';
    document.getElementById('editor-title').textContent = 'New record';
    document.getElementById('delete-record').hidden = true;
    document.getElementById('record-status').value = 'published';
    document.getElementById('category').value = 'community-announcements';
    document.getElementById('location-state').value = 'Adamawa';
    document.getElementById('location-lga').value = 'Yola';
    document.getElementById('category-details').value = '';
    updateCategoryDetailsHint();
  }

  function fillForm(record) {
    const item = record || {};
    document.getElementById('record-id').value = item.id || '';
    document.getElementById('editor-title').textContent = item.title ? 'Edit ' + item.title : 'Edit record';
    document.getElementById('delete-record').hidden = !item.id;

    setValue('category', item.category || 'community-announcements');
    setValue('slug', item.slug || '');
    setValue('title', item.title || '');
    setValue('excerpt', item.excerpt || '');
    setValue('body', item.body || '');
    setValue('source', item.source || '');
    setValue('author', item.author || '');
    setValue('image-url', item.image && item.image.url ? item.image.url : '');
    setValue('image-alt', item.image && item.image.alt ? item.image.alt : '');
    setValue('image-caption', item.image && item.image.caption ? item.image.caption : '');
    setValue('image-credit', item.image && item.image.credit ? item.image.credit : '');
    setValue('record-status', item.status || 'draft');
    setValue('published-at', item.publishedAt || '');
    setValue('event-date', item.eventDate || '');
    document.getElementById('featured').checked = Boolean(item.featured);
    document.getElementById('headline').checked = Boolean(item.headline);
    setValue('tags', Array.isArray(item.tags) ? item.tags.join(', ') : '');
    setValue('audience', Array.isArray(item.audience) ? item.audience.join(', ') : '');
    setValue('location-name', item.location && item.location.name ? item.location.name : '');
    setValue('location-address', item.location && item.location.address ? item.location.address : '');
    setValue('location-state', item.location && item.location.state ? item.location.state : 'Adamawa');
    setValue('location-lga', item.location && item.location.lga ? item.location.lga : 'Yola');
    setValue('location-latitude', item.location && item.location.latitude ? item.location.latitude : '');
    setValue('location-longitude', item.location && item.location.longitude ? item.location.longitude : '');
    setValue('contact-phone', item.contact && item.contact.phone ? item.contact.phone : '');
    setValue('contact-email', item.contact && item.contact.email ? item.contact.email : '');
    setValue('contact-website', item.contact && item.contact.website ? item.contact.website : '');
    document.getElementById('links').value = item.links && item.links.length ? JSON.stringify(item.links, null, 2) : '';
    document.getElementById('category-details').value = item.details && Object.keys(item.details).length
      ? JSON.stringify(item.details, null, 2)
      : '';
    updateCategoryDetailsHint();
  }

  function loadRecords(selectedId) {
    return request('/api/admin/content/community').then((data) => {
      state.records = data.items || [];
      if (selectedId) {
        state.selected = state.records.find(item => item.id === selectedId) || null;
        if (state.selected) fillForm(state.selected);
      }
      renderRecords();
      status('Loaded ' + state.records.length + ' community records.', 'success');
    }).catch((error) => {
      status(error.message, 'error');
    });
  }

  document.getElementById('new-record').addEventListener('click', () => {
    clearForm();
    renderRecords();
  });

  document.getElementById('category-filter').addEventListener('change', (event) => {
    state.filterCategory = event.target.value;
    renderRecords();
  });

  document.getElementById('category').addEventListener('change', () => updateCategoryDetailsHint(true));

  document.getElementById('reset-form').addEventListener('click', () => {
    if (state.selected) {
      fillForm(state.selected);
      return;
    }
    clearForm();
  });

  document.getElementById('delete-record').addEventListener('click', () => {
    const id = document.getElementById('record-id').value;
    if (!id || !window.confirm('Delete this community record?')) return;
    request('/api/admin/content/community/' + encodeURIComponent(id), { method: 'DELETE' })
      .then(() => {
        status('Record deleted.', 'success');
        clearForm();
        return loadRecords();
      })
      .catch((error) => status(error.message, 'error'));
  });

  document.getElementById('community-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const id = document.getElementById('record-id').value;
    let payload;
    try {
      payload = formPayload();
    } catch (error) {
      status(error.message, 'error');
      return;
    }

    const requestOptions = {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    };

    request(id ? '/api/admin/content/community/' + encodeURIComponent(id) : '/api/admin/content/community', requestOptions)
      .then((data) => {
        const saved = data.item;
        const message = saved && saved.status === 'published'
          ? 'Record saved and published.'
          : 'Record saved as ' + ((saved && saved.status) || payload.status) + '. Publish it to display it on the community page.';
        return loadRecords(saved && saved.id).then(() => {
          if (saved && state.selected && state.selected.id === saved.id) {
            status(message, 'success');
          }
        });
      })
      .catch((error) => status(error.message, 'error'));
  });

  clearForm();
  loadRecords();
})();
