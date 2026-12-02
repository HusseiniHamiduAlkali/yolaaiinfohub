(function () {
  'use strict';

  const state = { records: [], selected: null, filterCategory: 'all' };

  const categoryDetailTemplates = {
    'community-announcements': { announcement: { priority: '', issuingDepartment: '', reference: '', validFrom: '', validTo: '', affectedAreas: [], verified: false, keyPoints: [], actions: [], attachments: [], contactPoints: [] } },
    'top-stories': { news: { section: '', kicker: '', updatedAt: '', takeaways: [], bodyBlocks: [], readMinutes: null, views: null, likes: null, verified: true, authorDesk: '', authorAvatar: '', authorBio: '', authorBeat: '', authorEmail: '', authorSocial: '' } },
    'community-organisations': { organization: { acronym: '', type: '', foundedYear: null, registration: '', mission: '', about: [], focus: [], leaders: [], impact: [], hours: '' } },
    'activities-programs': { program: { type: '', host: '', lead: '', startDate: '', duration: '', schedule: '', venue: '', fee: '', ageRange: '', seats: null, filled: null, curriculum: [], eligibility: [], mentors: [] } },
    'health-services': { health: { providerType: '', services: [], hours: '', emergencyPhone: '', eligibility: '', facilities: [] } },
    'agric-services': { agriculturalService: { serviceType: '', provider: '', services: [], coverage: [], hours: '', eligibility: '' } },
    'radio-tv-stations': { station: { stationType: '', establishedYear: null, tagline: '', frequencies: [], schedule: [], presenters: [], coverage: [], contactLines: [] } },
    events: { event: { type: '', startDate: '', endDate: '', durationDays: null, venue: '', price: '', host: '', agenda: [], speakers: [], faq: [] } },
    'sustainable-initiatives': { initiative: { type: '', lead: '', sdgs: [], progress: null, kpis: [], targets: [], phases: [], partners: [], beforeImage: '', afterImage: '' } }
  };

  const detailObjectArrayFields = {
    news: {
      bodyBlocks: ['type', 'text', 'detail']
    },
    announcement: {
      attachments: ['name', 'type', 'size', 'url'],
      contactPoints: ['name', 'role', 'phone', 'whatsapp']
    },
    organization: {
      focus: ['icon', 'label'],
      leaders: ['name', 'role', 'image'],
      impact: ['value', 'label']
    },
    program: {
      curriculum: ['period', 'title', 'description'],
      mentors: ['name', 'role', 'image']
    },
    station: {
      frequencies: ['band', 'value'],
      schedule: ['time', 'title', 'language'],
      presenters: ['name', 'role', 'image'],
      contactLines: ['icon', 'label', 'value']
    },
    event: {
      agenda: ['day', 'time', 'title', 'type'],
      speakers: ['name', 'role', 'image'],
      faq: ['question', 'answer']
    },
    agriculturalService: {},
    initiative: {
      kpis: ['icon', 'value', 'label'],
      targets: ['label', 'current', 'target'],
      phases: ['title', 'date', 'status']
    }
  };
  const detailFieldLabels = {
    sdgs: 'Sustainable Development Goals',
    progress: 'Overall progress (%)',
    beforeImage: 'Before photo URL',
    afterImage: 'After photo URL',
    issuingDepartment: 'Issuing department',
    affectedAreas: 'Affected areas',
    validFrom: 'Valid from',
    validTo: 'Valid until',
    readMinutes: 'Reading time (minutes)',
    authorBio: 'Author biography',
    foundedYear: 'Year founded',
    startDate: 'Start date',
    endDate: 'End date',
    durationDays: 'Duration (days)',
    emergencyPhone: 'Emergency phone',
    establishedYear: 'Year established'
  };
  const detailLongTextFields = new Set(['about', 'mission', 'authorBio', 'description', 'eligibility', 'text']);
  const detailNumberFields = new Set(['readMinutes', 'views', 'likes', 'foundedYear', 'seats', 'filled', 'establishedYear', 'durationDays', 'progress', 'current', 'target', 'day']);
  const detailDateFields = new Set(['validFrom', 'validTo', 'startDate', 'endDate']);

  function detailLabel(field) {
    const labels = {
      type: 'Block type',
      text: 'Text or statistic value',
      detail: 'Attribution or statistic description'
    };
    return detailFieldLabels[field] || labels[field] || field.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, char => char.toUpperCase());
  }

  function detailInput(field, value, group, arrayField, index) {
    const itemField = arrayField || '';
    const fieldValue = value === undefined || value === null ? '' : value;
    const isNewsBodyBlockType = group === 'news' && arrayField === 'bodyBlocks' && field === 'type';
    const inputType = typeof fieldValue === 'boolean' || field === 'verified' || field === 'whatsapp'
      ? 'checkbox'
      : detailNumberFields.has(field)
        ? 'number'
        : detailDateFields.has(field)
          ? 'date'
          : /^(url|website|image|beforeImage|afterImage|authorAvatar)$/i.test(field)
            ? 'url'
            : field === 'authorEmail'
              ? 'email'
              : 'text';
    const attrs = [
      'data-detail-field="' + escapeHtml(field) + '"',
      arrayField ? 'data-detail-array="' + escapeHtml(arrayField) + '"' : '',
      index === undefined ? '' : 'data-detail-index="' + index + '"',
      itemField ? 'data-detail-item="' + escapeHtml(itemField) + '"' : '',
      inputType === 'checkbox' ? (fieldValue ? 'checked' : '') : isNewsBodyBlockType ? '' : 'value="' + escapeHtml(inputType === 'date' ? String(fieldValue).slice(0, 10) : fieldValue) + '"',
      inputType === 'number' && field === 'progress' ? 'min="0" max="100"' : '',
      inputType === 'number' && field !== 'progress' ? 'step="any"' : ''
    ].filter(Boolean).join(' ');
    const control = inputType === 'checkbox'
      ? '<input type="checkbox" ' + attrs + '>'
      : isNewsBodyBlockType
        ? '<select ' + attrs + '>' + [
          ['p', 'Paragraph'],
          ['h3', 'Section heading'],
          ['quote', 'Pull quote'],
          ['stat', 'Statistic']
        ].map(([optionValue, label]) => '<option value="' + optionValue + '"' + (fieldValue === optionValue ? ' selected' : '') + '>' + label + '</option>').join('') + '</select>'
      : detailLongTextFields.has(field)
        ? '<textarea ' + attrs + '>' + escapeHtml(fieldValue) + '</textarea>'
        : '<input type="' + inputType + '" ' + attrs + '>';
    return '<label class="detail-field">' + escapeHtml(detailLabel(field)) + control + '</label>';
  }

  function renderCategoryDetails(details) {
    const category = document.getElementById('category').value;
    const template = categoryDetailTemplates[category];
    const container = document.getElementById('category-details');
    if (!template) {
      container.innerHTML = '<p class="muted wide">Choose a community category to edit its details.</p>';
      return;
    }

    const group = Object.keys(template)[0];
    const fields = template[group];
    const values = details && details[group] && typeof details[group] === 'object' ? details[group] : {};
    container.innerHTML = Object.entries(fields).map(([field, defaultValue]) => {
      const value = values[field] === undefined ? defaultValue : values[field];
      if (!Array.isArray(defaultValue)) return detailInput(field, value, group);
      const itemFields = detailObjectArrayFields[group] && detailObjectArrayFields[group][field];
      const rows = itemFields
        ? (Array.isArray(value) ? value : []).map((item, index) =>
          '<div class="detail-array-row" data-detail-row><div class="detail-array-fields">' +
          itemFields.map(itemField => detailInput(itemField, item && item[itemField] === undefined && itemField === 'type' ? 'p' : item && item[itemField], group, field, index)).join('') +
          '</div><button class="button button-danger detail-remove" type="button" data-detail-remove>Remove</button></div>'
        ).join('')
        : (Array.isArray(value) ? value : []).map((item, index) =>
          '<div class="detail-array-row detail-simple-row" data-detail-row">' +
          detailInput(field, item, group, field, index) +
          '<button class="button button-danger detail-remove" type="button" data-detail-remove>Remove</button></div>'
        ).join('');
      return '<fieldset class="detail-array wide"><legend>' + escapeHtml(detailLabel(field)) +
        '</legend><div class="detail-array-list" data-detail-list="' + escapeHtml(field) + '">' + rows +
        '</div><button class="button detail-add" type="button" data-detail-add="' + escapeHtml(field) + '">Add ' +
        escapeHtml(detailLabel(field).replace(/s$/, '').toLowerCase()) + '</button></fieldset>';
    }).join('');
    container.dataset.group = group;
  }

  function readCategoryDetails() {
    const category = document.getElementById('category').value;
    const template = categoryDetailTemplates[category];
    if (!template) return {};
    const group = Object.keys(template)[0];
    const result = {};
    Object.entries(template[group]).forEach(([field, defaultValue]) => {
      if (Array.isArray(defaultValue)) {
        const list = document.querySelector('[data-detail-list="' + field + '"]');
        const itemFields = detailObjectArrayFields[group] && detailObjectArrayFields[group][field];
        result[field] = list ? Array.from(list.querySelectorAll('[data-detail-row]')).map(row => {
          if (!itemFields) {
            const input = row.querySelector('[data-detail-field="' + field + '"]');
            const value = input.value.trim();
            return detailNumberFields.has(field) ? (value === '' ? null : Number(value)) : value;
          }
          const item = {};
          itemFields.forEach(itemField => {
            const input = row.querySelector('[data-detail-item="' + itemField + '"]');
            if (!input) return;
            if (input.type === 'checkbox') item[itemField] = input.checked;
            else if (detailNumberFields.has(itemField)) item[itemField] = input.value === '' ? null : Number(input.value);
            else item[itemField] = input.value.trim();
          });
          return item;
        }).filter(item => item && (group === 'news' && field === 'bodyBlocks'
          ? item.text.trim()
          : typeof item !== 'object' || Object.values(item).some(value => value !== '' && value !== null && value !== false))) : [];
        return;
      }

      const input = document.querySelector('[data-detail-field="' + field + '"]');
      if (!input) return;
      if (input.type === 'checkbox') result[field] = input.checked;
      else if (detailNumberFields.has(field)) result[field] = input.value === '' ? null : Number(input.value);
      else result[field] = input.value.trim();
    });
    return { [group]: result };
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
    node.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
  }

  function friendlyRequestError(error) {
    if (error.status === 401) {
      return 'Your admin session may have expired. Sign in again, then retry.';
    }
    if (error.status === 403) {
      return 'This account could not make that change. Refresh the page and check that you have community content admin access.';
    }
    if (error.status === 400) {
      return 'Please check the record fields and category-specific details. ' + error.message;
    }
    if (error.status === 404) {
      return 'This record could not be found. Reload the records list and try again.';
    }
    if (error.status === 409) {
      return 'A record with this slug already exists. Change the slug or select the existing record.';
    }
    if (error.status >= 500) {
      return 'The community service had a problem saving this record. Your changes were not confirmed; please try again shortly.';
    }
    if (error.isNetworkError) {
      return 'Could not connect to the community service. Check that the backend is running and your connection is working, then retry.';
    }
    return error.message || 'Something went wrong. Please try again.';
  }

  function request(url, options = {}) {
    return fetch(apiBase() + url, Object.assign({
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' }
    }, options)).catch((error) => {
      if (error instanceof TypeError) {
        const networkError = new Error(error.message);
        networkError.isNetworkError = true;
        throw networkError;
      }
      throw error;
    }).then(async (response) => {
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const requestError = new Error(payload.error || 'Request failed');
        requestError.status = response.status;
        throw requestError;
      }
      return payload;
    });
  }

  function uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('scope', 'community');
    return fetch(apiBase() + '/api/admin/uploads/image', { method: 'POST', credentials: 'include', body: formData })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          const error = new Error(payload.error || 'Image upload failed.');
          error.status = response.status;
          throw error;
        }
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

  function renderRelatedLinks(links = []) {
    const container = document.getElementById('related-links-list');
    container.innerHTML = (Array.isArray(links) ? links : []).map((link, index) =>
      '<div class="detail-array-row" data-related-link-row><div class="detail-array-fields">' +
      '<label class="detail-field">Link title<input type="text" data-related-link-label value="' + escapeHtml(link && link.label) + '" placeholder="Read more" /></label>' +
      '<label class="detail-field">Web address<input type="text" data-related-link-url value="' + escapeHtml(link && link.url) + '" placeholder="https://example.com or /local-page.html" /></label>' +
      '</div><button class="button button-danger detail-remove" type="button" data-related-link-remove aria-label="Remove related link ' + (index + 1) + '">Remove</button></div>'
    ).join('');
  }

  function readRelatedLinks() {
    return Array.from(document.querySelectorAll('[data-related-link-row]')).map((row) => ({
      label: row.querySelector('[data-related-link-label]').value.trim(),
      url: row.querySelector('[data-related-link-url]').value.trim()
    }));
  }

  function renderGallery(images = []) {
    const container = document.getElementById('image-gallery-list');
    const entries = Array.isArray(images) ? images : [];
    const rows = Array.from({ length: Math.max(2, entries.length) }, (_, index) => {
      const image = entries[index] || {};
      return '<div class="detail-array-row" data-gallery-image-row><div class="detail-array-fields">' +
        '<label class="detail-field">Image URL<input type="text" data-gallery-field="url" value="' + escapeHtml(image.url) + '" placeholder="Data/Images/community/example.jpg" /></label>' +
        '<label class="detail-field">Alt text<input type="text" data-gallery-field="alt" value="' + escapeHtml(image.alt) + '" /></label>' +
        '<label class="detail-field">Caption<input type="text" data-gallery-field="caption" value="' + escapeHtml(image.caption) + '" /></label>' +
        '<label class="detail-field">Credit<input type="text" data-gallery-field="credit" value="' + escapeHtml(image.credit) + '" /></label>' +
        '</div><button class="button button-danger detail-remove" type="button" data-gallery-image-remove aria-label="Remove detail image ' + (index + 1) + '">Remove</button></div>';
    }).join('');
    container.innerHTML = rows;
  }

  function readGallery() {
    return Array.from(document.querySelectorAll('[data-gallery-image-row]')).map((row) => ({
      url: row.querySelector('[data-gallery-field="url"]').value.trim(),
      alt: row.querySelector('[data-gallery-field="alt"]').value.trim(),
      caption: row.querySelector('[data-gallery-field="caption"]').value.trim(),
      credit: row.querySelector('[data-gallery-field="credit"]').value.trim()
    })).filter(image => image.url || image.alt || image.caption || image.credit);
  }

  function formPayload() {
    const details = readCategoryDetails();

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
      gallery: readGallery(),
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
      links: readRelatedLinks().filter(link => link.label || link.url)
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
    document.getElementById('translate-record').hidden = true;
    document.getElementById('delete-record').hidden = true;
    document.getElementById('record-status').value = 'published';
    document.getElementById('category').value = 'community-announcements';
    document.getElementById('location-state').value = 'Adamawa';
    document.getElementById('location-lga').value = 'Yola';
    renderGallery();
    renderRelatedLinks();
    renderCategoryDetails();
  }

  function fillForm(record) {
    const item = record || {};
    document.getElementById('record-id').value = item.id || '';
    document.getElementById('editor-title').textContent = item.title ? 'Edit ' + item.title : 'Edit record';
    document.getElementById('translate-record').hidden = !item.id;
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
    renderGallery(item.gallery);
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
    renderRelatedLinks(item.links);
    renderCategoryDetails(item.details);
  }

  function loadRecords(selectedId, options = {}) {
    const showStatus = options.showStatus !== false;
    if (showStatus) status('Loading community records…', 'info');
    return request('/api/admin/content/community').then((data) => {
      state.records = data.items || [];
      if (selectedId) {
        state.selected = state.records.find(item => item.id === selectedId) || null;
        if (state.selected) fillForm(state.selected);
      }
      renderRecords();
      if (showStatus) {
        status('Community records are ready. ' + state.records.length + ' record' + (state.records.length === 1 ? '' : 's') + ' loaded.', 'success');
      }
      return true;
    }).catch((error) => {
      if (showStatus) status(friendlyRequestError(error), 'error');
      return false;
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

  document.getElementById('category').addEventListener('change', () => renderCategoryDetails());
  document.getElementById('add-related-link').addEventListener('click', () => {
    renderRelatedLinks([...readRelatedLinks(), { label: '', url: '' }]);
    const rows = document.querySelectorAll('[data-related-link-row]');
    rows[rows.length - 1].querySelector('[data-related-link-label]').focus();
  });
  document.getElementById('add-gallery-image').addEventListener('click', () => {
    renderGallery([...readGallery(), {}]);
    const rows = document.querySelectorAll('[data-gallery-image-row]');
    rows[rows.length - 1].querySelector('[data-gallery-field="url"]').focus();
  });
  document.getElementById('image-upload').addEventListener('change', (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    event.target.disabled = true;
    status('Uploading main image…', 'info');
    uploadImage(file).then((uploaded) => {
      document.getElementById('image-url').value = uploaded.url;
      status('Image uploaded. Save the record to publish the change.', 'success');
    }).catch((error) => status(friendlyRequestError(error), 'error'))
      .finally(() => { event.target.value = ''; event.target.disabled = false; });
  });
  document.getElementById('gallery-images-upload').addEventListener('change', (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    event.target.disabled = true;
    status('Uploading ' + files.length + ' gallery images…', 'info');
    Promise.all(files.map(uploadImage)).then((uploads) => {
      renderGallery(readGallery().concat(uploads.map((upload) => ({ url: upload.url, alt: '', caption: '', credit: '' }))));
      status(uploads.length + ' gallery images uploaded. Save the record to publish the change.', 'success');
    }).catch((error) => status(friendlyRequestError(error), 'error'))
      .finally(() => { event.target.value = ''; event.target.disabled = false; });
  });
  document.getElementById('image-gallery-list').addEventListener('click', (event) => {
    const removeButton = event.target.closest('[data-gallery-image-remove]');
    if (!removeButton) return;
    const row = removeButton.closest('[data-gallery-image-row]');
    if (!row) return;
    row.remove();
    renderGallery(readGallery());
  });
  document.getElementById('related-links-list').addEventListener('click', (event) => {
    const removeButton = event.target.closest('[data-related-link-remove]');
    if (!removeButton) return;
    const row = removeButton.closest('[data-related-link-row]');
    if (!row) return;
    const rows = Array.from(document.querySelectorAll('[data-related-link-row]'));
    const index = rows.indexOf(row);
    const links = readRelatedLinks();
    links.splice(index, 1);
    renderRelatedLinks(links);
  });
  document.getElementById('category-details').addEventListener('click', (event) => {
    const addButton = event.target.closest('[data-detail-add]');
    if (addButton) {
      const category = document.getElementById('category').value;
      const template = categoryDetailTemplates[category];
      if (!template) return;
      const group = Object.keys(template)[0];
      const field = addButton.dataset.detailAdd;
      const itemFields = detailObjectArrayFields[group] && detailObjectArrayFields[group][field];
      const current = readCategoryDetails()[group];
      current[field].push(itemFields
        ? Object.fromEntries(itemFields.map(itemField => [itemField, itemField === 'whatsapp' ? false : itemField === 'type' && group === 'news' && field === 'bodyBlocks' ? 'p' : '']))
        : (detailNumberFields.has(field) ? null : ''));
      renderCategoryDetails({ [group]: current });
      return;
    }

    const removeButton = event.target.closest('[data-detail-remove]');
    if (!removeButton) return;
    const row = removeButton.closest('[data-detail-row]');
    const list = removeButton.closest('[data-detail-list]');
    if (!row || !list) return;
    const category = document.getElementById('category').value;
    const group = Object.keys(categoryDetailTemplates[category] || {})[0];
    if (!group) return;
    const current = readCategoryDetails()[group];
    const rows = Array.from(list.querySelectorAll('[data-detail-row]'));
    const index = rows.indexOf(row);
    if (index < 0) return;
    current[list.dataset.detailList].splice(index, 1);
    renderCategoryDetails({ [group]: current });
  });

  document.getElementById('reset-form').addEventListener('click', () => {
    if (state.selected) {
      fillForm(state.selected);
      return;
    }
    clearForm();
  });

  document.getElementById('translate-record').addEventListener('click', () => {
    const id = document.getElementById('record-id').value;
    if (!id) return;
    const translateButton = document.getElementById('translate-record');
    translateButton.disabled = true;
    status('Queuing translations for this record…', 'info');
    request('/api/admin/content/community/' + encodeURIComponent(id) + '/translate', { method: 'POST' })
      .then(() => status('Translations are being generated in the background. Check the public record after selecting another language in a moment.', 'success'))
      .catch((error) => status(friendlyRequestError(error), 'error'))
      .finally(() => { translateButton.disabled = false; });
  });

  document.getElementById('delete-record').addEventListener('click', () => {
    const id = document.getElementById('record-id').value;
    if (!id || !window.confirm('Delete this community record?')) return;
    const deleteButton = document.getElementById('delete-record');
    deleteButton.disabled = true;
    status('Deleting community record…', 'info');
    request('/api/admin/content/community/' + encodeURIComponent(id), { method: 'DELETE' })
      .then(() => {
        clearForm();
        return loadRecords(undefined, { showStatus: false }).then((loaded) => {
          status(loaded
            ? 'Community record deleted.'
            : 'The record was deleted, but the list could not refresh. Reload this page to confirm.', loaded ? 'success' : 'error');
        });
      })
      .catch((error) => status(friendlyRequestError(error), 'error'))
      .finally(() => { deleteButton.disabled = false; });
  });

  document.getElementById('community-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const saveButton = document.getElementById('save-record');
    if (saveButton.disabled) return;
    const id = document.getElementById('record-id').value;
    let payload;
    try {
      payload = formPayload();
    } catch (error) {
      status(error.message, 'error');
      return;
    }

    const recordTitle = payload.title.en || payload.slug;
    saveButton.disabled = true;
    saveButton.textContent = payload.status === 'published' ? 'Publishing…' : 'Saving…';
    status((payload.status === 'published' ? 'Publishing “' : 'Saving “') + recordTitle + '”…', 'info');

    const requestOptions = {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    };

    request(id ? '/api/admin/content/community/' + encodeURIComponent(id) : '/api/admin/content/community', requestOptions)
      .then((data) => {
        const saved = data.item;
        const savedStatus = (saved && saved.status) || payload.status;
        const translationNotice = data.translationsQueued
          ? 'Translations are being generated in the background.'
          : 'Automatic translation is not configured on this server yet.';
        return loadRecords(saved && saved.id, { showStatus: false }).then((loaded) => {
          if (!loaded) {
            status('Your changes were saved, but the records list could not refresh. Reload this page to confirm the latest status.', 'error');
            return;
          }
          status(savedStatus === 'published'
            ? '“' + recordTitle + '” is published and available on the community page. ' + translationNotice
            : '“' + recordTitle + '” was saved as ' + savedStatus + '. ' + translationNotice, 'success');
        });
      })
      .catch((error) => status(friendlyRequestError(error), 'error'))
      .finally(() => {
        saveButton.disabled = false;
        saveButton.textContent = 'Save record';
      });
  });

  clearForm();
  loadRecords();
})();
