const navigation = document.querySelector('#navigation');
const toggle = document.querySelector('.menu');
const header = document.querySelector('.masthead');

function setMenu(open) {
  navigation.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
toggle.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));
header.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('pointerdown', event => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
window.matchMedia('(max-width: 1000px)').addEventListener('change', () => setMenu(false));

// Let the content travel into view before starting its entrance.
function enableScrollReveals() {
  if (!('IntersectionObserver' in window)) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const blocks = document.querySelectorAll(
    '.hero-text > *, .proof p, .section-head > *, .service-grid article, .portraits figure, ' +
    '.process > *, .market-text > *, .markets > img, .careers .wrap > *, .contact .wrap > *, footer .wrap'
  );
  const enter = new IntersectionObserver(entries => {
    const counts = new Map();
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const block = entry.target;
      if (!block.classList.contains('reveal-pending')) continue;
      // Only stagger elements arriving together, including pairs on mobile.
      const order = counts.get(block.parentElement) || 0;
      counts.set(block.parentElement, order + 1);
      block.style.setProperty('--delay', Math.min(order, 3) * 135 + 'ms');
      block.classList.replace('reveal-pending', 'reveal-in');
    }
  }, {rootMargin: '0px 0px -72px 0px'});

  // Re-arm only after a full exit below the screen. A small reversal while
  // reading never makes an on-screen card disappear or restart.
  const reset = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting && entry.boundingClientRect.top > window.innerHeight) {
        entry.target.classList.replace('reveal-in', 'reveal-pending');
      }
    }
  }, {rootMargin: '0px 0px 32px 0px'});

  function syncMotion() {
    enter.disconnect();
    reset.disconnect();
    blocks.forEach(block => {
      block.classList.remove('reveal-in', 'reveal-pending');
      if (reducedMotion.matches) return;
      block.classList.add('reveal-pending');
      enter.observe(block);
      reset.observe(block);
    });
  }
  reducedMotion.addEventListener('change', syncMotion);
  syncMotion();
}
enableScrollReveals();

const stagePhoto = document.querySelector('#stage-photo');
const stages = document.querySelectorAll('details[name="phase"]');
stages.forEach(stage => {
  stage.addEventListener('toggle', () => {
    if (!stage.open) return;
    stages.forEach(other => {
      if (stage !== other) other.open = false;
    });
    stagePhoto.src = 'images/' + stage.dataset.photo + '.webp';
    stagePhoto.alt = stage.dataset.alt;
  });
});

const dialog = document.querySelector('#bid-dialog');
const form = document.querySelector('#bid-form');
const statusLine = document.querySelector('#draft-status');
const manual = document.querySelector('#manual-copy');
const recipient = 'benjaminc.3276@outlook.com';

function clearStatus() {
  statusLine.textContent = '';
  manual.hidden = true;
}
document.querySelectorAll('[data-bid]').forEach(button => {
  button.addEventListener('click', () => {
    setMenu(false);
    clearStatus();
    dialog.showModal();
    dialog.scrollTop = 0;
  });
});
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const frame = dialog.getBoundingClientRect();
  if (event.clientX < frame.left || event.clientX > frame.right ||
      event.clientY < frame.top || event.clientY > frame.bottom) dialog.close();
});
form.addEventListener('input', event => {
  if (event.target.required) {
    event.target.setCustomValidity(event.target.value.trim() ? '' : 'Please fill out this field.');
  }
  clearStatus();
});
function prepareRequest() {
  const data = new FormData(form);
  const project = data.get('project').trim();
  const scope = data.get('scope');
  const subject = 'Bid request | ' + project + ' | ' + scope;
  const body = [
    'Hi Ben,', '',
    'Please consider the following project for a bid.', '',
    'Project and location: ' + project,
    'Scope: ' + scope,
    'Bid due: ' + (data.get('due') || 'To be confirmed'), '',
    data.get('notes').trim(), '',
    data.get('sender').trim(),
    data.get('email').trim()
  ].join('\r\n');
  return { subject, body };
}
form.addEventListener('submit', event => {
  event.preventDefault();
  const { subject, body } = prepareRequest();
  statusLine.textContent = 'Send the draft in your email app. If it didn’t open, use Copy details and email Ben directly.';
  manual.hidden = true;
  window.location.href = 'mailto:' + recipient + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
});
document.querySelector('#copy').addEventListener('click', async () => {
  if (!form.reportValidity()) return;
  const { subject, body } = prepareRequest();
  const text = 'To: ' + recipient + '\nSubject: ' + subject + '\n\n' + body;
  try {
    await navigator.clipboard.writeText(text);
    statusLine.textContent = 'Copied. Paste the details into your email to Ben.';
    manual.hidden = true;
  } catch {
    manual.value = text;
    manual.hidden = false;
    manual.focus();
    manual.select();
    statusLine.textContent = 'Copy the selected details and paste them into an email to Ben.';
  }
});
