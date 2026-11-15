(() => {
  const mainContent = document.getElementById('main-content');
  const topButton = document.getElementById('scroll-to-top');
  const bottomButton = document.getElementById('scroll-to-bottom');
  if (!mainContent || !topButton || !bottomButton) return;

  let lastPosition = null;
  let direction = null;

  function getScrollContext() {
    const style = window.getComputedStyle ? window.getComputedStyle(mainContent) : null;
    const canScrollMain = mainContent.scrollHeight > mainContent.clientHeight
      && style
      && /(auto|scroll|overlay)/.test(style.overflowY);
    if (canScrollMain) {
      return {
        position: mainContent.scrollTop,
        maximum: mainContent.scrollHeight - mainContent.clientHeight,
        templateTop: 0,
        scrollTo: (top) => mainContent.scrollTo({ top, behavior: 'smooth' })
      };
    }

    const root = document.scrollingElement || document.documentElement;
    const scrollPosition = window.scrollY || window.pageYOffset || root.scrollTop || 0;
    const documentHeight = Math.max(root.scrollHeight, document.body ? document.body.scrollHeight : 0);
    const templateTop = mainContent.getBoundingClientRect().top + scrollPosition;
    return {
      position: scrollPosition,
      maximum: Math.max(0, documentHeight - window.innerHeight),
      templateTop,
      scrollTo: (top) => window.scrollTo({ top, behavior: 'smooth' })
    };
  }

  function handleScroll() {
    const context = getScrollContext();
    if (lastPosition === null) {
      lastPosition = context.position;
      return;
    }

    if (context.position > lastPosition) direction = 'down';
    else if (context.position < lastPosition) direction = 'up';
    lastPosition = context.position;

    if (direction === 'down') {
      topButton.hidden = true;
      bottomButton.hidden = context.maximum - context.position <= 2;
    } else if (direction === 'up') {
      bottomButton.hidden = true;
      topButton.hidden = context.position - context.templateTop <= 2;
    }
  }

  lastPosition = getScrollContext().position;

  topButton.addEventListener('click', () => {
    const context = getScrollContext();
    context.scrollTo(context.templateTop);
  });

  bottomButton.addEventListener('click', () => {
    const context = getScrollContext();
    context.scrollTo(context.maximum);
  });

  window.addEventListener('scroll', handleScroll, { passive: true });
  mainContent.addEventListener('scroll', handleScroll, { passive: true });

  if (typeof MutationObserver === 'function') {
    new MutationObserver(() => {
      lastPosition = getScrollContext().position;
      direction = null;
      topButton.hidden = true;
      bottomButton.hidden = true;
    }).observe(mainContent, { childList: true });
  }
})();
