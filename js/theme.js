// theme.js: light or dark mode. Loaded in the <head> of every page, so the colours are right before anything is drawn.
// A choice made with the header switch is saved in this browser; with no saved choice, the page follows the device setting.
// css/style.css swaps the colour tokens on <html data-theme="dark">. hero.js and simulator.js repaint their
// canvas when they hear the 'themechange' event.

// Tells css/style.css that scripts run, so small screens get the menu button (js/site.js) instead of the plain link grid.
// It is set here, in the <head>, so the page never flashes the grid first.
document.documentElement.classList.add('js');

const THEME_KEY = 'theme';
const deviceDark = window.matchMedia('(prefers-color-scheme: dark)');

// savedTheme() → 'light', 'dark' or null (nothing saved yet, or the browser blocks storage)
function savedTheme() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch (error) {
    return null;
  }
}

// applyTheme(theme): switches the page to 'light' or 'dark' and tells the other scripts
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const toggle = document.querySelector('.theme-toggle');
  if (toggle) toggle.setAttribute('aria-pressed', String(theme === 'dark'));
  document.dispatchEvent(new CustomEvent('themechange'));
}

// fadeToTheme(theme): like applyTheme, but the old colours fade smoothly into the new ones.
// The browser takes a picture of the page, switches the theme, then cross-fades the picture into the new page
// (a "view transition"; its speed is set in css/style.css). Browsers without it, or with reduce motion on, switch at once.
function fadeToTheme(theme) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduceMotion) {
    applyTheme(theme);
    return;
  }
  const transition = document.startViewTransition(function () { applyTheme(theme); });
  // If the browser skips the fade (e.g. the tab is hidden), the theme has still changed, so there is nothing to report
  transition.ready.catch(function () {});
  transition.finished.catch(function () {});
}

applyTheme(savedTheme() || (deviceDark.matches ? 'dark' : 'light'));  // first paint: no fade

// If the device itself switches (e.g. automatic dark mode at night) and no choice is saved, follow it
deviceDark.addEventListener('change', function () {
  if (!savedTheme()) fadeToTheme(deviceDark.matches ? 'dark' : 'light');
});

// The header switch: flips the theme and remembers the choice for the other pages and later visits
document.addEventListener('DOMContentLoaded', function () {
  const toggle = document.querySelector('.theme-toggle');
  if (!toggle) return;
  toggle.hidden = false;  // the switch stays hidden if JavaScript is off, since it would do nothing
  toggle.setAttribute('aria-pressed', String(document.documentElement.dataset.theme === 'dark'));
  toggle.addEventListener('click', function () {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (error) {
      // Storage is blocked: the switch still works, but only until the page is left
    }
    fadeToTheme(next);
  });
});
