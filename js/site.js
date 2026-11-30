// site.js: small effects shared by every page (loaded last on each page). Nothing here changes content.
// With "reduce motion" turned on, the headings simply stay visible.

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// scanHeadingsIntoView(): each section heading below the fold is revealed by a scan line
// the first time it scrolls into view (the animation itself is .scan-run in css/style.css)
function scanHeadingsIntoView() {
  if (prefersReducedMotion || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(function (entries) {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.replace('scan-waiting', 'scan-run');
        observer.unobserve(entry.target);
      }
    }
  }, { rootMargin: '0px 0px -12% 0px' });

  for (const heading of document.querySelectorAll('main h2')) {
    // Only hide headings the visitor has not seen yet, so nothing on screen flickers
    if (heading.getBoundingClientRect().top > window.innerHeight) {
      heading.classList.add('scan-waiting');
      observer.observe(heading);
    }
  }
}

// highlightTocOnScroll(): marks the "On this page" link of the section being read (model and references pages)
function highlightTocOnScroll() {
  const links = document.querySelectorAll('.toc a');
  if (links.length === 0 || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(function (entries) {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const link of links) {
        link.classList.toggle('is-current', link.getAttribute('href') === '#' + entry.target.id);
      }
    }
  }, { rootMargin: '-35% 0px -60% 0px' });  // a section counts as "being read" when it crosses this band

  for (const link of links) {
    const section = document.querySelector(link.getAttribute('href'));
    if (section) observer.observe(section);
  }
}

scanHeadingsIntoView();
highlightTocOnScroll();
