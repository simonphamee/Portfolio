'use strict';

// The full project list and all documents work without JavaScript.
const find = (selector, scope = document) => scope.querySelector(selector);
const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
document.documentElement.classList.add('ready');
find('[data-year]').textContent = new Date().getFullYear();

// Keep the testbed recording independent of the illustrative network below it.
const piPlayer = find('#pi-player');
if (piPlayer) {
  const points = all('[data-seek]');
  const syncChapter = () => {
    const current = points.filter(b => Number(b.dataset.seek) <= piPlayer.currentTime).at(-1);
    points.forEach(b => {
      if (b === current && !piPlayer.ended) b.setAttribute('aria-current','time');
      else b.removeAttribute('aria-current');
    });
  };
  points.forEach(button => button.addEventListener('click', () => {
    piPlayer.currentTime = Number(button.dataset.seek);
    piPlayer.play().catch(() => piPlayer.focus());
    const bounds = piPlayer.getBoundingClientRect();
    if (bounds.top < find('.header').offsetHeight || bounds.bottom > innerHeight) {
      piPlayer.scrollIntoView({block:'center'});
    }
  }));
  ['playing','timeupdate','seeked','ended'].forEach(event => piPlayer.addEventListener(event,syncChapter));
}

const nav = find('#navigation');
const menu = find('.toggle');
function setMenu(open) {
  nav.classList.toggle('is-open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');
}
menu.addEventListener('click', () => {
  const opening = !nav.classList.contains('is-open');
  setMenu(opening);
  if (opening) find('a',nav).focus({preventScroll:true});
});
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('focusin', e => {
  if (!nav.contains(e.target) && e.target !== menu) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    menu.focus();
  }
});
window.matchMedia('(max-width: 740px)').addEventListener('change', () => setMenu(false));

if (find('.hero')) {
  const boston = new Intl.DateTimeFormat('en-US',{
    timeZone:'America/New_York', hour:'numeric', minute:'2-digit', timeZoneName:'short'
  });
  const clock = find('#boston-time');
  function updateClock() { clock.textContent = boston.format(new Date()); }
  updateClock();
  setInterval(updateClock,10000);

  // The delay uses the same 770,000 km path as the antenna report.
  const ping = find('.ping-btn');
  const label = find('span',ping);
  const scene = find('.illustration');
  const live = find('#ping-result');
  const transit = 770000 / 299792.458 * 1000;
  let reset;
  ping.addEventListener('click', () => {
    if (scene.classList.contains('sending')) return;
    clearTimeout(reset);
    scene.classList.add('sending');
    ping.setAttribute('aria-disabled','true');
    live.textContent = 'Simulating a signal to the Moon.';
    label.textContent = 'Sending…';
    setTimeout(() => {label.textContent = 'Returning…';}, transit / 2);
    setTimeout(() => {
      scene.classList.remove('sending');
      ping.removeAttribute('aria-disabled');
      const seconds = (transit/1000).toFixed(2);
      label.textContent = `Echo · ${seconds} s`;
      live.textContent = `Simulated round trip in ${seconds} seconds.`;
      reset = setTimeout(() => { label.textContent = 'Ping the Moon'; },4300);
    },transit);
  });

  const filters = all('[data-filter]');
  const projects = all('[data-fields]');
  function showProjects(value) {
    filters.forEach(button => button.setAttribute('aria-pressed', String(value === button.dataset.filter)));
    let count = 0;
    projects.forEach(project => {
      project.hidden = value !== 'all' && !project.dataset.fields.split(' ').includes(value);
      if (!project.hidden) count++;
    });
    find('#result-count').textContent = `${count} projects shown`;
  }
  filters.forEach(button => button.addEventListener('click', () => {
    showProjects(button.dataset.filter);
    history.replaceState({filter:button.dataset.filter},'');
  }));
  if (history.state?.filter) showProjects(history.state.filter);

  // Keep the section anchors from the previous portfolio usable.
  function openAnchor() {
    const anchor = document.getElementById(location.hash.slice(1));
    if (!anchor) return;
    if (anchor.matches('details')) anchor.open = true;
    if (anchor.matches('details')) anchor.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange',openAnchor);
  openAnchor();

  const links = all('a',nav);
  function markActive() {
    const atBottom = window.innerHeight + scrollY >= document.documentElement.scrollHeight - 8;
    const active = atBottom ? links.at(-1) : links.filter(link =>
      find(link.hash).getBoundingClientRect().top <= Math.min(205,innerHeight * .3)
    ).pop();
    links.forEach(link => {
      if (link === active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  markActive();
  window.addEventListener('scroll',markActive,{passive:true});
  window.addEventListener('resize',markActive);
  document.addEventListener('toggle',markActive,true);

  const copy = find('.copy-btn');
  const email = find('.email a');
  const feedback = find('.feedback');
  let clearFeedback;
  copy.addEventListener('click',async () => {
    clearTimeout(clearFeedback);
    try {
      await navigator.clipboard.writeText(email.textContent);
      copy.classList.add('done');
      feedback.textContent = 'Email copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = 'Email selected. Use Copy to save it.';
    }
    clearFeedback = setTimeout(() => {
      copy.classList.remove('done');
      feedback.textContent = '';
    },2600);
  });
}

// Use a single selection per figure. Without JS, all images remain in the gallery.
const views = find('.design-views');
if (views) {
  const frames = all('.study-frame', views);
  const controls = all('[data-frame]', views);
  controls.forEach(button => button.addEventListener('click', () => {
    frames.forEach((frame,i) => { frame.hidden = i !== Number(button.dataset.frame); });
    controls.forEach(control => control.setAttribute('aria-pressed',String(control===button)));
  }));
}

// These examples show the binary link model, independent of any hardware.
const network = find('.node-study');
if (network) {
  const examples = {
    all: {off:[], note:'Each node receives updates directly from both of its neighbors.'},
    relay: {off:['02'], note:'A and C no longer hear each other directly. B is their only shared neighbor.'},
    isolate: {off:['02','12'], note:'A and B still exchange updates. C has only its own reading to work with.'}
  };
  const choices = all('[data-example]',network);
  choices.forEach(button => button.addEventListener('click', () => {
    const active = examples[button.dataset.example];
    choices.forEach(choice => choice.setAttribute('aria-pressed',String(choice===button)));
    all('[data-pair]',network).forEach(item => {
      const off = active.off.includes(item.dataset.pair);
      item.classList.toggle('disconnected',off);
      if (item.tagName === 'TD') item.textContent = off ? '0' : '1';
    });
    find('.explanation',network).textContent = active.note;
  }));
}

const diameter = find('#dish');
if (diameter) {
  // Both transmit and receive gains scale with the square of diameter.
  function updateEstimate() {
    const meters = diameter.valueAsNumber;
    const snr = 20 + 40 * Math.log10(meters / 14.1);
    find('#size').textContent = meters.toFixed(1) + ' m';
    find('#snr').textContent = snr.toFixed(1) + ' dB';
    diameter.setAttribute('aria-valuetext', meters.toFixed(1) + ' meters, modeled SNR ' + snr.toFixed(1) + ' decibels');
  }
  diameter.addEventListener('input',updateEstimate);
  updateEstimate();
}

const dialog = find('#viewer');
if (dialog && dialog.showModal) {
  const pictures = all('.enlarge');
  const img = find('.full',dialog);
  const prev = find('.prev',dialog);
  const next = find('.next',dialog);
  let current = 0;
  const n = pictures.length;
  prev.hidden = next.hidden = n < 2;
  function display(index) {
    current = (index + n) % n;
    const picture = pictures[current];
    img.src = picture.href;
    find('.original',dialog).href = picture.href;
    img.alt = find('img',picture).alt;
    const caption = find('.caption',dialog);
    caption.textContent = picture.dataset.caption;
    if (n > 1) {
      const counter = document.createElement('small');
      counter.textContent = `${current + 1} / ${n}`;
      caption.append(counter);
    }
  }
  pictures.forEach((link,i) => {
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click',e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      display(i);
      dialog.showModal();
    });
  });
  find('.dismiss',dialog).addEventListener('click',() => dialog.close());
  prev.addEventListener('click',() => display(current-1));
  next.addEventListener('click',() => display(current+1));
  dialog.addEventListener('click',e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown',e => {
    if (e.key === 'ArrowRight') display(current + 1);
    if (e.key === 'ArrowLeft') display(current - 1);
  });
  let start;
  img.addEventListener('touchstart',e => { start = e.touches[0].clientX; },{passive:true});
  img.addEventListener('touchend',e => {
    const delta = e.changedTouches[0].clientX - start;
    if (Math.abs(delta) > 60) display(current + (delta < 0 ? 1 : -1));
  },{passive:true});
}
