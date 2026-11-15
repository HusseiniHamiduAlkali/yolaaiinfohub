
// Load common AI utilities first
if (!window.commonAILoaded) {
  const script = document.createElement('script');
  script.src = 'scripts/commonAI.js';
  script.onload = () => { window.commonAILoaded = true; };
  document.head.appendChild(script);
}


window.renderSection = function() {
  ensureNavbarLoaded();
  if (!document.getElementById('global-css')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'styles/global.css';
    link.id = 'global-css';
    document.head.appendChild(link);
  }

  function initExpandableCardSections() {
    const groups = document.querySelectorAll('.section3[data-category]');
    groups.forEach((group) => {
      const container = group.querySelector('.section4-container');
      if (!container) return;
      const cards = Array.from(container.querySelectorAll('.section4'));
      const button = group.querySelector('.see-all');
      if (!button) return;
      if (cards.length <= 3) {
        button.hidden = true;
        cards.forEach((card) => {
          card.hidden = card.dataset.inlineFallbackHidden === 'true';
        });
        return;
      }

      let expanded = false;
      const updateState = () => {
        cards.forEach((card, index) => {
          const visible = card.dataset.inlineFallbackHidden !== 'true' && (expanded || index < 3);
          card.hidden = !visible;
          card.classList.toggle('hiding', !visible);
          card.classList.toggle('showing', visible);
        });

        button.hidden = false;
        button.textContent = expanded ? 'Show less' : 'See all (' + cards.length + ')';
        button.setAttribute('aria-expanded', String(expanded));
      };

      button.addEventListener('click', () => {
        expanded = !expanded;
        updateState();
      });

      updateState();
    });
  }

  // Load HTML template from file for separation of concerns
  return fetch('templates/agro.html').then(r => r.text()).then(html => {
    document.getElementById('main-content').innerHTML = html;
    initExpandableCardSections();
    if (window.setupInlineOfflineCardFallback) {
      window.setupInlineOfflineCardFallback();
    }
    
    
      // Scroll reveal for service cards in the servi template
      if ('IntersectionObserver' in window) {
        const revealCards = document.querySelectorAll('.section4');
        let lastScrollY = window.scrollY || document.documentElement.scrollTop || 0;
        let scrollDirection = 'down';

        window.addEventListener('scroll', () => {
          const currentY = window.scrollY || document.documentElement.scrollTop || 0;
          if (currentY > lastScrollY) {
            scrollDirection = 'down';
          } else if (currentY < lastScrollY) {
            scrollDirection = 'up';
          }
          lastScrollY = currentY;
        }, { passive: true });

        if (revealCards.length) {
          const cardObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
              if (entry.isIntersecting) {
                entry.target.classList.remove('hiding');
                entry.target.classList.add('showing');
                if (scrollDirection === 'up') {
                  entry.target.classList.add('instant');
                  requestAnimationFrame(() => entry.target.classList.remove('instant'));
                }
              } else if (scrollDirection === 'down') {
                entry.target.classList.add('hiding');
                entry.target.classList.remove('showing');
              }
            });
          }, { threshold: 0.2, rootMargin: '100px 0px' });
          revealCards.forEach(card => cardObserver.observe(card));
        }
      }


  }).catch(err => {
    console.error('Failed to load home template:', err);
    document.getElementById('main-content').innerHTML = '<p>Failed to load content.</p>';
  });  
};
