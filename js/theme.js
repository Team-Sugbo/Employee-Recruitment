// theme.js: light or dark mode. Loaded in the <head> of every page, so the colours are right before anything is drawn.
// A choice made with the header switch is saved in this browser; with no saved choice, the page follows the device setting.
// css/style.css swaps the colour tokens on <html data-theme="dark">. hero.js and simulator.js repaint their
// canvas when they hear the 'themechange' event.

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

applyTheme(savedTheme() || (deviceDark.matches ? 'dark' : 'light'));

// If the device itself switches (e.g. automatic dark mode at night) and no choice is saved, follow it
deviceDark.addEventListener('change', function () {
  if (!savedTheme()) applyTheme(deviceDark.matches ? 'dark' : 'light');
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
    applyTheme(next);
  });
});
