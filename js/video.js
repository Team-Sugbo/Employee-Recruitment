// video.js: "lights down" for the video walkthrough on the home page.
// While the video plays, the rest of the page dims like a cinema and small score bars move beside the heading.
// Pausing, pressing Escape, clicking outside the video or tabbing away brings the lights back up.
// When the video ends, a button to the simulator appears. Without JavaScript the video still plays as normal.

(function () {
  const frame = document.querySelector('.video-frame iframe');
  if (!frame) return;

  const section = frame.closest('section');
  const head = section.querySelector('.rail-head');

  // The dark layer behind the video section (added here because it is only useful with the player script)
  const lights = document.createElement('div');
  lights.className = 'lights';
  lights.setAttribute('aria-hidden', 'true');
  document.body.appendChild(lights);

  // The playing indicator: four bars growing from a baseline, like the simulator's dashboard
  const status = document.createElement('p');
  status.className = 'now-playing';
  status.innerHTML =
    '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
    '<span class="hint-mouse">Playing. Press Esc or click outside the video to turn the lights back up.</span>' +
    '<span class="hint-touch">Playing. Tap outside the video to turn the lights back up.</span>';
  head.appendChild(status);

  // Shown when the video ends: the next step for the viewer
  const next = document.createElement('p');
  next.className = 'video-next';
  next.hidden = true;
  next.innerHTML = '<span>Seen the walkthrough? Try the decisions yourself.</span> <a class="button button-primary" href="simulator.html">Open the simulator</a>';
  section.querySelector('.video-frame').after(next);

  function setLights(down) {
    document.documentElement.classList.toggle('lights-down', down);
    section.classList.toggle('is-playing', down);
  }

  // The YouTube player reports its state: 1 = playing, 2 = paused, 0 = ended
  function onStateChange(event) {
    if (event.data === 1) {
      setLights(true);
      next.hidden = true;
    } else if (event.data === 2) {
      setLights(false);
    } else if (event.data === 0) {
      setLights(false);
      next.hidden = false;
    }
  }

  lights.addEventListener('click', function () { setLights(false); });

  // The empty space around the video is part of its section, so a click there counts as outside the video too
  section.addEventListener('click', function (event) {
    if (!event.target.closest('a, button')) setLights(false);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') setLights(false);
  });

  // Moving keyboard focus to anything outside the video section turns the lights up, so focus is never hidden
  document.addEventListener('focusin', function (event) {
    if (!section.contains(event.target)) setLights(false);
  });

  // Load YouTube's player script, which tells us when the video plays, pauses or ends
  frame.src += (frame.src.includes('?') ? '&' : '?') + 'enablejsapi=1&rel=0&origin=' + encodeURIComponent(location.origin);
  window.onYouTubeIframeAPIReady = function () {
    new YT.Player(frame, { events: { onStateChange: onStateChange } });
  };
  const api = document.createElement('script');
  api.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(api);
})();
