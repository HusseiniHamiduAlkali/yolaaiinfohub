(function() {
  const apiBase = window.API_BASE || window.getAPIBase?.() || '';
  const form = document.getElementById('announcement-form');
  const status = document.getElementById('status');
  const list = document.getElementById('announcement-list');

  function showStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle('error', isError);
    status.setAttribute('aria-live', isError ? 'assertive' : 'polite');
  }

  function friendlyError(error, action) {
    if (error.status === 401) return 'Your admin session may have expired. Sign in again, then retry.';
    if (error.status === 403) return 'Your account does not have permission to ' + action + '.';
    if (error.status === 400) return 'Please check the announcement details. ' + error.message;
    if (error.status === 429) return 'Too many announcements were sent in a short time. Wait a little, then retry.';
    if (error.status >= 500) return 'The notification service could not ' + action + ' right now. Please try again shortly.';
    if (error instanceof TypeError) return 'Could not connect to the notification service. Check your connection and retry.';
    return error.message || 'Unable to ' + action + '. Please try again.';
  }

  async function getJson(response, fallback) {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || fallback);
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function renderAnnouncements(items) {
    list.replaceChildren();
    if (!items.length) {
      list.innerHTML = '<p>No announcements have been published yet.</p>';
      return;
    }

    items.forEach(item => {
      const article = document.createElement('article');
      article.className = 'announcement';
      const title = document.createElement('h3');
      title.textContent = item.title;
      const date = document.createElement('time');
      date.dateTime = item.createdAt;
      date.textContent = new Date(item.createdAt).toLocaleString();
      const body = document.createElement('p');
      body.textContent = item.body;
      const link = document.createElement('a');
      link.href = item.url;
      link.textContent = item.url;
      article.append(title, date, body, link);
      list.appendChild(article);
    });
  }

  async function loadAnnouncements() {
    const response = await fetch(`${apiBase}/api/admin/notifications`, { credentials: 'include' });
    const data = await getJson(response, 'Unable to load announcements.');
    renderAnnouncements(data.items || []);
  }

  async function initialize() {
    const response = await fetch(`${apiBase}/api/me`, { credentials: 'include' });
    const user = await getJson(response, 'Sign in with an administrator account to continue.');
    if (!user.loggedIn || user.accountStatus !== 'active' || !['admin', 'content-admin'].includes(user.role)) {
      throw new Error('This page is available to active administrator accounts only.');
    }
    await loadAnnouncements();
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Publishing…';
    showStatus('Publishing announcement…');
    try {
      const response = await fetch(`${apiBase}/api/admin/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
      const data = await getJson(response, 'Unable to publish announcement.');
      const pushStatus = data.push?.skipped
        ? ' In-app notice saved; Web Push is not configured on the server.'
        : data.push?.error
          ? ` ${data.push.error}`
          : ` Push sent to ${data.push?.sent || 0} subscriptions; ${data.push?.failed || 0} failed.`;
      showStatus(`Announcement published to ${data.recipientCount} users.${pushStatus}`);
      form.reset();
      form.elements.url.value = '/index.html';
      try {
        await loadAnnouncements();
      } catch (error) {
        showStatus('Announcement was published, but the recent announcements list could not refresh. Reload this page to confirm it.', true);
      }
    } catch (error) {
      showStatus(friendlyError(error, 'publish the announcement'), true);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Publish announcement';
    }
  });

  initialize().catch(error => {
    showStatus(friendlyError(error, 'load announcements'), true);
    list.replaceChildren();
  });
})();
