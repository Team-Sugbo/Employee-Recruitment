// theme.js: light or dark mode. Loaded in the <head> of every page, so the colours are right before anything is drawn.
// The header menu offers System, Light and Dark. Light or Dark is saved in this browser; System (the default) follows the device.
// css/style.css swaps the colour tokens on <html data-theme="dark">. hero.js and simulator.js repaint their
// canvas when they hear the 'themechange' event.

// Tells css/style.css that scripts run, so small screens get the menu button (js/site.js) instead of the plain link grid.
// It is set here, in the <head>, so the page never flashes the grid first.
document.documentElement.classList.add('js');

const THEME_KEY = 'theme';
const deviceDark = window.matchMedia('(prefers-color-scheme: dark)');

// Icons for the header button and the menu: half-filled circle = follow the device, sun = light, moon = dark
const THEME_ICONS = {
  system: '<circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 1.75a8.25 8.25 0 0 0 0 16.5z" fill="currentColor"/>',
  light: '<circle cx="10" cy="10" r="3.75" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 1.5v2.25M10 16.25v2.25M1.5 10h2.25M16.25 10h2.25M4 4l1.6 1.6M14.4 14.4 16 16M4 16l1.6-1.6M14.4 5.6 16 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  dark: '<path d="M16.5 12.6A7 7 0 0 1 7.4 3.5a7 7 0 1 0 9.1 9.1z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'
};
const THEME_NAMES = { system: 'System', light: 'Light', dark: 'Dark' };

// savedChoice() → 'light', 'dark' or 'system' (nothing saved yet, or the browser blocks storage, means 'system')
function savedChoice() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch (error) {
    return 'system';
  }
}

// themeFor(choice) → the colours to show: 'system' follows the device setting
function themeFor(choice) {
  if (choice === 'system') return deviceDark.matches ? 'dark' : 'light';
  return choice;
}

// applyTheme(theme): switches the page to 'light' or 'dark' and tells the other scripts
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.dispatchEvent(new CustomEvent('themechange'));
}

// fadeToTheme(theme): like applyTheme, but the old colours fade smoothly into the new ones.
// The browser takes a picture of the page, switches the theme, then cross-fades the picture into the new page
// (a "view transition"; its speed is set in css/style.css). Browsers without it, or with reduce motion on, switch at once.
function fadeToTheme(theme) {
  if (document.documentElement.dataset.theme === theme) return;  // e.g. Dark chosen while System was already dark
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

applyTheme(themeFor(savedChoice()));  // first paint: no fade

// If the device itself switches (e.g. automatic dark mode at night) and System is chosen, follow it
deviceDark.addEventListener('change', function () {
  if (savedChoice() === 'system') fadeToTheme(themeFor('system'));
});

// The header button opens a small menu: System, Light or Dark. The choice is remembered for the other pages
// and later visits. Escape or a click elsewhere closes the menu.
document.addEventListener('DOMContentLoaded', function () {
  const toggle = document.querySelector('.theme-toggle');
  if (!toggle) return;
  toggle.hidden = false;  // the button stays hidden if JavaScript is off, since it would do nothing
  toggle.removeAttribute('aria-pressed');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'theme-menu');

  // Wrap the button so the menu can sit just below it
  const picker = document.createElement('div');
  picker.className = 'theme-picker';
  toggle.before(picker);
  picker.appendChild(toggle);

  const menu = document.createElement('div');
  menu.className = 'theme-menu';
  menu.id = 'theme-menu';
  menu.hidden = true;
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', 'Colour theme');
  for (const choice of ['system', 'light', 'dark']) {
    const option = document.createElement('button');
    option.type = 'button';
    option.dataset.choice = choice;
    option.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true">' + THEME_ICONS[choice] + '</svg><span>' + THEME_NAMES[choice] + '</span>';
    menu.appendChild(option);
  }
  picker.appendChild(menu);

  // showChoice(): the header icon and label show the current choice, and the menu marks it
  function showChoice() {
    const choice = savedChoice();
    toggle.querySelector('svg').innerHTML = THEME_ICONS[choice];
    toggle.setAttribute('aria-label', 'Theme: ' + THEME_NAMES[choice]);
    toggle.title = 'Theme: ' + THEME_NAMES[choice];
    for (const option of menu.children) option.setAttribute('aria-pressed', String(option.dataset.choice === choice));
  }

  function setOpen(open) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }

  toggle.addEventListener('click', function () {
    const open = menu.hidden;
    setOpen(open);
    if (open) menu.querySelector('[aria-pressed="true"]').focus();
  });

  menu.addEventListener('click', function (event) {
    const option = event.target.closest('button');
    if (!option) return;
    try {
      if (option.dataset.choice === 'system') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, option.dataset.choice);
    } catch (error) {
      // Storage is blocked: the choice still works, but only until the page is left
    }
    showChoice();
    setOpen(false);
    toggle.focus();
    fadeToTheme(themeFor(savedChoice()));
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });

  // A click or focus anywhere outside the button and its menu closes the menu
  document.addEventListener('click', function (event) {
    if (!picker.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', function (event) {
    if (!picker.contains(event.target)) setOpen(false);
  });

  showChoice();
});
