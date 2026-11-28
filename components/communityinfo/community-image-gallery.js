(function () {
  'use strict';

  window.createCommunityImageGallery = function (images, resolveImageUrl) {
    const entries = Array.isArray(images) ? images.filter(image => image && image.url) : [];
    if (!entries.length) return null;

    const section = document.createElement('section');
    section.className = 'community-image-gallery';
    const heading = document.createElement('h2');
    heading.textContent = 'More photos';
    const grid = document.createElement('div');
    grid.className = 'community-image-gallery-grid';

    entries.forEach((image) => {
      const source = typeof resolveImageUrl === 'function' ? resolveImageUrl(image.url) : image.url;
      if (!source) return;
      let url;
      try {
        url = new URL(source, window.location.origin + '/');
      } catch {
        return;
      }
      if (!['http:', 'https:'].includes(url.protocol)) return;

      const figure = document.createElement('figure');
      figure.className = 'community-image-gallery-item';
      const img = document.createElement('img');
      img.src = url.href;
      img.alt = image.alt || '';
      img.loading = 'lazy';
      figure.appendChild(img);

      const caption = [image.caption, image.credit ? 'Credit: ' + image.credit : ''].filter(Boolean).join(' · ');
      if (caption) {
        const figcaption = document.createElement('figcaption');
        figcaption.textContent = caption;
        figure.appendChild(figcaption);
      }
      grid.appendChild(figure);
    });

    if (!grid.childElementCount) return null;
    section.append(heading, grid);
    return section;
  };
})();
