window.NotificationManager = window.NotificationManager || {};

(function() {
  const manager = window.NotificationManager;
  const getApiBase = () => window.API_BASE || window.getAPIBase?.() || '';
  let ecoInfoSyncPromise = null;
  const defaultEcoInfoAlerts = [
    { title: 'Harmattan dust advisory', body: 'Dust levels rise sharply between 6am and 10am. Limit outdoor exercise and cover market produce.', level: 'warn', at: Date.now() - 36e5 * 5 },
    { title: 'Drain clearing — Jimeta North', body: 'ADSEPA crews clear the Karewa channel this Saturday. Move waste bags away from the channel edge.', level: 'info', at: Date.now() - 36e5 * 26 },
    { title: 'Buy-back price update', body: 'PET bottles now fetch a higher rate per kilogram at the Jimeta hub through the end of the month.', level: 'info', at: Date.now() - 36e5 * 50 }
  ];

  manager.getEcoInfoAlerts = function(alerts = []) {
    const uniqueAlerts = new Map();
    [...defaultEcoInfoAlerts, ...(Array.isArray(alerts) ? alerts : [])].forEach(alert => {
      if (!alert || typeof alert.title !== 'string' || typeof alert.body !== 'string') return;
      const key = `${alert.title.trim()}\n${alert.body.trim()}`;
      if (key !== '\n' && !uniqueAlerts.has(key)) uniqueAlerts.set(key, alert);
    });
    return [...uniqueAlerts.values()].slice(0, 10);
  };

  function base64UrlToUint8Array(value) {
    const padding = '='.repeat((4 - value.length % 4) % 4);
    const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    return Uint8Array.from(raw, character => character.charCodeAt(0));
  }

  async function responseError(response, fallback) {
    const data = await response.json().catch(() => ({}));
    return new Error(data.error || fallback);
  }

  manager.init = async function() {
    manager.mountInbox();
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      console.warn('Push notifications are not supported by this browser.');
      return false;
    }

    return Notification.permission === 'granted';
  };

  manager.requestPermission = async function() {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  };

  manager.subscribeToPushNotifications = async function() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      throw new Error('Push notifications are not supported by this browser.');
    }
    if (!await manager.requestPermission()) {
      throw new Error('Notification permission was not granted.');
    }

    const apiBase = getApiBase();
    const keyResponse = await fetch(`${apiBase}/api/notifications/vapid-public-key`, { credentials: 'include' });
    if (!keyResponse.ok) throw await responseError(keyResponse, 'Push notifications are not configured.');
    const { publicKey } = await keyResponse.json();
    if (!publicKey) throw new Error('The server did not provide a push public key.');

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlToUint8Array(publicKey)
      });
    }

    const saveResponse = await fetch(`${apiBase}/api/notifications/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ subscription: subscription.toJSON() })
    });
    if (!saveResponse.ok) throw await responseError(saveResponse, 'Unable to save push subscription.');
    return true;
  };

  manager.unsubscribeFromPushNotifications = async function() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return true;
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) return true;

    const response = await fetch(`${getApiBase()}/api/notifications/unsubscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ endpoint: subscription.endpoint })
    });
    if (!response.ok) throw await responseError(response, 'Unable to remove push subscription.');
    try {
      await subscription.unsubscribe();
    } catch (error) {
      console.warn('Browser push subscription could not be removed locally:', error);
    }
    return true;
  };

  manager.sendNotification = async function(title, options = {}) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    const notificationOptions = {
      icon: '/Data/Images/jippujam.jpg',
      badge: '/Data/Images/jippujam.jpg',
      tag: options.tag || 'notification',
      ...options
    };
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, notificationOptions);
    } else {
      new Notification(title, notificationOptions);
    }
    return true;
  };

  manager.notifyMessageReceived = async function(section = '', preview = '') {
    if (!document.hidden) return;
    await manager.sendNotification('Response Received', {
      body: preview ? `${preview.substring(0, 100)}...` : `New response from ${section || 'AI Assistant'}`,
      tag: `message-${Date.now()}`
    });
  };

  manager.notifyFAQSelected = async function(faqText = '') {
    await manager.sendNotification('FAQ Selected', { body: faqText.substring(0, 100), tag: 'faq-notification' });
  };

  manager.notifyWelcome = async function() {
    await manager.sendNotification('Welcome to Yola AI Info Hub!', {
      body: 'Your AI assistant for Yola. Ask me anything!',
      tag: 'welcome'
    });
  };

  manager.loadInbox = async function() {
    const panel = document.getElementById('notification-inbox');
    const list = panel?.querySelector('.notification-inbox-list');
    if (!panel || !list) return;
    list.innerHTML = '<p class="notification-inbox-empty">Loading notifications…</p>';

    let alerts = [];
    try {
      const alertsResponse = await fetch(`${getApiBase()}/api/alerts`, { credentials: 'include' });
      if (!alertsResponse.ok) throw await responseError(alertsResponse, 'Unable to load EcoInfo alerts.');
      alerts = await alertsResponse.json();
    } catch (error) {
      console.error('EcoInfo alerts could not be loaded from the API:', error);
    }

    try {
      await manager.syncEcoInfoAlerts(manager.getEcoInfoAlerts(alerts));
    } catch (error) {
      console.error('EcoInfo alerts could not be synced to the notification inbox:', error);
    }

    try {
      const response = await fetch(`${getApiBase()}/api/notifications`, { credentials: 'include' });
      if (!response.ok) throw await responseError(response, 'Unable to load notifications.');
      const { items = [], unreadCount = 0 } = await response.json();
      document.querySelectorAll('.notification-inbox-badge').forEach(badge => {
        badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
        badge.hidden = unreadCount === 0;
      });
      list.replaceChildren();
      if (!items.length) {
        list.innerHTML = '<p class="notification-inbox-empty">You have no notifications yet.</p>';
        return;
      }
      items.forEach(item => {
        const row = document.createElement('a');
        row.className = `notification-inbox-item${item.read ? '' : ' is-unread'}`;
        row.href = item.url || '/index.html';
        const title = document.createElement('strong');
        title.textContent = item.title;
        const category = document.createElement('span');
        category.className = `notification-category${item.category === 'EcoInfo' ? ' notification-category-ecoinfo' : ''}`;
        category.textContent = `${item.category || 'General'} notifications`;
        const body = document.createElement('span');
        body.textContent = item.body;
        const date = document.createElement('time');
        date.dateTime = item.createdAt;
        date.textContent = new Date(item.createdAt).toLocaleString();
        row.append(category, title, body, date);
        row.addEventListener('click', async event => {
          const targetUrl = new URL(row.href, window.location.href);
          const section = targetUrl.searchParams.get('section');
          const spaSections = new Set([
            'home', 'eduinfo', 'dealzinfo', 'agroinfo',
            'naviinfo', 'communityinfo', 'ecoinfo', 'serviinfo'
          ]);
          const canNavigateInApp = targetUrl.origin === window.location.origin
            && (targetUrl.pathname === '/' || targetUrl.pathname.endsWith('/index.html'))
            && spaSections.has(section);

          if (canNavigateInApp) {
            event.preventDefault();
            panel.hidden = true;
            document.querySelector('.notification-inbox-toggle')?.setAttribute('aria-expanded', 'false');
            window.history.pushState({}, '', `${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`);
            if (typeof window.loadSection === 'function') window.loadSection(section);
            else window.location.assign(targetUrl.href);
          }

          if (!item.read) {
            if (!canNavigateInApp) event.preventDefault();
            try {
              const readResponse = await fetch(`${getApiBase()}/api/notifications/${encodeURIComponent(item.id)}/read`, {
                method: 'PATCH',
                credentials: 'include'
              });
              if (!readResponse.ok) throw await responseError(readResponse, 'Unable to mark notification as read.');
              if (!canNavigateInApp) await manager.loadInbox();
            } catch (error) {
              console.error(error);
            }
            if (!canNavigateInApp && row.href) window.location.assign(row.href);
          }
        });
        list.appendChild(row);
      });
    } catch (error) {
      console.error('Notification inbox load failed:', error);
      list.innerHTML = '<p class="notification-inbox-empty">Notifications could not be loaded. Try again.</p>';
    }
  };

  manager.syncEcoInfoAlerts = async function(alerts) {
    if (!Array.isArray(alerts) || !alerts.length) return { added: 0 };
    if (!ecoInfoSyncPromise) {
      ecoInfoSyncPromise = (async() => {
        const response = await fetch(`${getApiBase()}/api/notifications/ecoinfo/sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ alerts })
        });
        if (response.status === 401) return { added: 0, authenticated: false };
        if (!response.ok) throw await responseError(response, 'Unable to add EcoInfo alerts to notifications.');
        return response.json();
      })();
    }

    try {
      const result = await ecoInfoSyncPromise;
      if (result.authenticated === false) ecoInfoSyncPromise = null;
      return result;
    } catch (error) {
      ecoInfoSyncPromise = null;
      throw error;
    }
  };

  manager.mountInbox = function() {
    const auth = document.getElementById('navbar-auth');
    const loggedIn = Boolean(window.currentUser?.username);
    if (!loggedIn) {
      document.getElementById('notification-inbox')?.remove();
      auth?.querySelector('.notification-inbox-toggle')?.remove();
      document.querySelector('.mobile-menu-profile-header .notification-inbox-toggle')?.remove();
      return;
    }

    const closeInbox = () => {
      const panel = document.getElementById('notification-inbox');
      if (!panel) return;
      panel.hidden = true;
      document.querySelectorAll('.notification-inbox-toggle')
        .forEach(control => control.setAttribute('aria-expanded', 'false'));
    };

    const openInbox = (button) => {
      const panel = document.getElementById('notification-inbox');
      if (!panel) return;
      const open = panel.hidden;
      panel.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      document.querySelectorAll('.notification-inbox-toggle')
        .forEach(control => {
          if (control !== button) control.setAttribute('aria-expanded', 'false');
        });
      if (open) manager.loadInbox();
    };

    if (!manager.inboxDismissalHandlersAdded) {
        document.addEventListener('click', event => {
          const panel = document.getElementById('notification-inbox');
          const target = event.target;
          if (!panel || panel.hidden || !(target instanceof Element)) return;
          if (panel.contains(target) || target.closest('.notification-inbox-toggle')) return;
          closeInbox();
        });
        manager.inboxDismissalHandlersAdded = true;
    }

    const createToggle = () => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'notification-inbox-toggle';
      button.setAttribute('aria-label', 'Open notifications');
      button.setAttribute('aria-expanded', 'false');
      button.innerHTML = '<i class="fas fa-bell" aria-hidden="true"></i><span class="notification-inbox-badge" hidden></span>';
      button.addEventListener('click', () => openInbox(button));
      return button;
    };

    if (window.matchMedia('(min-width: 701px)').matches) {
      document.querySelector('.mobile-menu-profile-header .notification-inbox-toggle')?.remove();
      if (auth && !auth.querySelector('.notification-inbox-toggle')) {
        auth.appendChild(createToggle());
      }
    } else {
      auth?.querySelector('.notification-inbox-toggle')?.remove();
      const profileHeader = document.querySelector('.mobile-menu-profile-header');
      if (profileHeader && !profileHeader.querySelector('.notification-inbox-toggle')) {
        profileHeader.appendChild(createToggle());
      }
    }

    if (!document.getElementById('notification-inbox')) {
      const panel = document.createElement('section');
      panel.id = 'notification-inbox';
      panel.className = 'notification-inbox';
      panel.setAttribute('aria-label', 'Notifications');
      panel.hidden = true;
      panel.innerHTML = '<div class="notification-inbox-header"><h2>Notifications</h2><button type="button" class="notification-mark-all">Mark all read</button></div><div class="notification-inbox-list"></div>';
      panel.querySelector('.notification-mark-all').addEventListener('click', async () => {
        closeInbox();
        try {
          const response = await fetch(`${getApiBase()}/api/notifications/read-all`, {
            method: 'PATCH',
            credentials: 'include'
          });
          if (!response.ok) throw await responseError(response, 'Unable to update notifications.');
          await manager.loadInbox();
        } catch (error) {
          console.error(error);
        }
      });
      document.body.appendChild(panel);
      manager.loadInbox();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', manager.init, { once: true });
  } else {
    manager.init();
  }

  new MutationObserver(() => manager.mountInbox()).observe(document.body, { childList: true, subtree: true });
})();
