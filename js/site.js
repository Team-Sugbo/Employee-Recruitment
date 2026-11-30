// site.js: small effects shared by every page (loaded last on each page). Nothing here changes content.
// With "reduce motion" turned on, the headings simply stay visible.

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrowScreen = window.matchMedia('(max-width: 767px)');  // same width as the small-screen menu in css/style.css

// setUpMenu(): on small screens the four links open as a full-screen menu from the "Menu" button.
// While it is open, the page behind it cannot be reached with Tab ("inert") and Escape closes it.
function setUpMenu() {
  const button = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  if (!button || !nav) return;

  const label = button.querySelector('.menu-label');
  const behind = document.querySelectorAll('.skip-link, main, .score-strip, .site-footer');
  button.hidden = false;  // the button stays hidden if JavaScript is off; the links then show as a plain list

  function isOpen() {
    return button.getAttribute('aria-expanded') === 'true';
  }

  function setOpen(open) {
    document.documentElement.classList.toggle('menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Close' : 'Menu';
    for (const element of behind) element.inert = open;
  }

  button.addEventListener('click', function () { setOpen(!isOpen()); });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && isOpen()) {
      setOpen(false);
      button.focus();
    }
  });

  // Turning the phone sideways (or widening the window) past the menu width shows the normal links again
  narrowScreen.addEventListener('change', function () { setOpen(false); });

  // Coming back with the browser's Back button can restore the page exactly as it was left, menu open; close it
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) setOpen(false);
  });
}

// addBackToTop(): a round button that appears once you are more than a screen down the page.
// It is added by this script because without JavaScript it would do nothing.
function addBackToTop() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'to-top';
  button.setAttribute('aria-label', 'Back to top');
  button.innerHTML =
    '<svg class="to-top-ring" viewBox="0 0 52 52" aria-hidden="true">' +
      '<circle class="track" cx="26" cy="26" r="24" pathLength="100"/>' +
      '<circle class="fill" cx="26" cy="26" r="24" pathLength="100"/>' +
    '</svg>' +
    '<svg class="to-top-arrow" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M10 16V4M4.5 9.5 10 4l5.5 5.5"/>' +
    '</svg>';
  document.body.appendChild(button);

  let shown = false;
  function showOrHide() {
    const show = window.scrollY > window.innerHeight;
    if (show !== shown) {
      shown = show;
      button.classList.toggle('is-shown', show);
    }
  }
  window.addEventListener('scroll', showOrHide, { passive: true });
  showOrHide();

  button.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    // Move keyboard focus to the top too; otherwise it would stay on this button, which is about to disappear
    document.querySelector('.site-title').focus({ preventScroll: true });
  });
}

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

setUpMenu();
addBackToTop();
scanHeadingsIntoView();
highlightTocOnScroll();
