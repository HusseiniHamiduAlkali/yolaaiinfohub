(function () {
  const preloader = document.getElementById('app-preloader');
  if (!preloader) return;

  // The inline bootstrap in index.html decides this before first paint. This
  // script must also stop here so a return to the app does not fetch or start
  // the Lottie animation again.
  if (window.__showAppPreloader === false) {
    preloader.hidden = true;
    preloader.setAttribute('aria-hidden', 'true');
    return;
  }

  const startedAt = performance.now();
  const minimumVisibleDuration = 900;
  const maximumWaitDuration = 15000;
  const animationContainer = document.getElementById('app-preloader-animation');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let animationReady = Promise.resolve();

  if (!prefersReducedMotion && animationContainer) {
    if (window.lottie && typeof window.lottie.loadAnimation === 'function') {
      animationReady = fetch('/Assets/yola-startup-animation.json')
        .then(response => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.json();
        })
        .then(animationData => {
          const backgroundLayer = animationData.layers.find(layer => layer.nm === 'bg');
          if (backgroundLayer) backgroundLayer.hd = true;

          const animation = window.lottie.loadAnimation({
            container: animationContainer,
            renderer: 'svg',
            loop: true,
            autoplay: true,
            animationData,
            rendererSettings: {
              preserveAspectRatio: 'xMidYMid meet'
            }
          });

          return new Promise(resolve => {
            const onReady = () => {
              animation.removeEventListener('DOMLoaded', onReady);
              animation.removeEventListener('data_failed', onFailure);
              resolve();
            };
            const onFailure = () => {
              console.error('Failed to load the Yola startup animation.');
              onReady();
            };
            animation.addEventListener('DOMLoaded', onReady);
            animation.addEventListener('data_failed', onFailure);
          });
        })
        .catch(error => {
          console.error('Could not start the Yola startup animation:', error);
        });
    } else {
      console.error('The Lottie player is unavailable; continuing without the startup animation.');
    }
  }

  const pageReady = document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
  const sectionReady = Promise.resolve(window.__initialAppSectionReady).catch(error => {
    console.error('The initial app section failed to load:', error);
  });

  let timeoutId;
  const startupTimeout = new Promise(resolve => {
    timeoutId = window.setTimeout(() => {
      console.warn('App startup took too long; dismissing the startup overlay.');
      resolve();
    }, maximumWaitDuration);
  });

  Promise.race([
    Promise.all([pageReady, sectionReady, animationReady]),
    startupTimeout
  ]).then(() => {
    window.clearTimeout(timeoutId);
    const remainingVisibleDuration = Math.max(
      0,
      minimumVisibleDuration - (performance.now() - startedAt)
    );
    window.setTimeout(() => {
      preloader.classList.add('app-preloader--hidden');
      preloader.setAttribute('aria-hidden', 'true');
      window.setTimeout(() => {
        preloader.hidden = true;
      }, 350);
    }, remainingVisibleDuration);
  }).catch(error => {
    console.error('Could not complete the app startup overlay:', error);
    preloader.classList.add('app-preloader--hidden');
    preloader.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => {
      preloader.hidden = true;
    }, 350);
  });
})();
