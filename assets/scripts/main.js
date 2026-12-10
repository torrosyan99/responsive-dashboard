function initSidebar(sidebar) {
  const toggle = document.querySelector('.top-nav__toggle');
  const backdrop = document.querySelector('.dashboard__backdrop');
  const mobile = matchMedia('(max-width: 768px)');

  function setExpanded(expanded) {
    sidebar.classList.toggle('sidebar--open', expanded);
    sidebar.classList.toggle('sidebar--compact', !expanded && !mobile.matches);
    toggle.setAttribute('aria-expanded', String(expanded));
  }

  toggle.addEventListener('click', () => {
    setExpanded(toggle.getAttribute('aria-expanded') === 'false');
  });
  backdrop.addEventListener('click', () => setExpanded(false));
  sidebar.addEventListener('click', (event) => {
    if (event.target.closest('.accordion__toggle')) setExpanded(true);
  });

  function syncViewport() {
    setExpanded(!mobile.matches);
  }

  mobile.addEventListener('change', syncViewport);
  syncViewport();
}

function initAccordion(accordion) {
  accordion.addEventListener('click', (event) => {
    const toggle = event.target.closest('.accordion__toggle');
    if (!toggle || toggle.closest('.accordion') !== accordion) return;

    const collapsed = toggle.getAttribute('aria-expanded') === 'false';
    const expand = collapsed || Boolean(toggle.closest('.sidebar--compact'));
    for (const button of accordion.querySelectorAll('.accordion__toggle')) {
      if (button.closest('.accordion') !== accordion) continue;

      const expanded = button === toggle && expand;
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      button.setAttribute('aria-expanded', String(expanded));
      panel.classList.toggle('accordion__panel--collapsed', !expanded);
    }
  });
}

// Profile photo
document.querySelector('#photo')?.addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (!file?.type.startsWith('image/')) return;

  const photo = document.querySelector('.profile__avatar img');
  if (photo.src) URL.revokeObjectURL(photo.src);
  photo.onload = () => {
    photo.hidden = false;
  };
  photo.onerror = () => {
    photo.hidden = true;
  };
  photo.src = URL.createObjectURL(file);
});

// Password strength
document.querySelector('#new-password')?.addEventListener('input', (event) => {
  const value = event.target.value;
  const checks = [
    value.length >= 12,
    /[a-z]/.test(value) && /[A-Z]/.test(value),
    /\d/.test(value),
    /[^a-z\d]/i.test(value)
  ];
  const passed = checks.filter(Boolean).length;
  const score = value.length ? Math.max(1, passed) : 0;

  document.querySelector('#strength').value = score;
  document.querySelector('#strength-text').textContent = ['—', 'Weak', 'Fair', 'Good', 'Strong'][score];
});

// One-time code
function initOtp(group) {
  const digits = group.querySelectorAll('input');

  digits.forEach((digit, index) => {
    digit.addEventListener('focus', () => digit.select());

    digit.addEventListener('input', () => {
      digit.value = digit.value.replace(/\D/g, '').slice(-1);
      if (digit.value) digits[index + 1]?.focus();
    });

    digit.addEventListener('keydown', (event) => {
      if (event.key === 'Backspace' && !digit.value) {
        event.preventDefault();
        digits[index - 1]?.focus();
      }
    });

    digit.addEventListener('paste', (event) => {
      event.preventDefault();
      const code = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, digits.length - index);
      if (!code) return;

      [...code].forEach((value, offset) => {
        digits[index + offset].value = value;
      });
      digits[Math.min(index + code.length, digits.length - 1)].focus();
    });
  });
}

// Digits-only text fields
document.addEventListener('input', (event) => {
  const input = event.target;
  if (!input.matches('input.input-number') || event.isComposing) return;

  const digits = input.value.replace(/\D/g, '');
  if (digits === input.value) return;

  const caret = input.value.slice(0, input.selectionStart).replace(/\D/g, '').length;
  input.value = digits;
  input.setSelectionRange(caret, caret);
});

// Tag fields
function initTagField(field) {
  const entry = field.querySelector('input');
  const tags = new Set();

  function addTag(value) {
    const tag = value.trim();
    if (!tag || tags.has(tag)) return;
    tags.add(tag);

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'tag-field__tag';
    chip.textContent = tag;
    chip.setAttribute('aria-label', 'Remove ' + tag);
    chip.addEventListener('click', () => {
      tags.delete(tag);
      chip.remove();
      entry.focus();
    });
    entry.before(chip);
  }

  (field.dataset.tags || '').split(',').forEach(addTag);
  entry.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    addTag(entry.value);
    entry.value = '';
  });
}

// Date ranges
function initDateRange(range) {
  const start = range.querySelector('[data-start]');
  const end = range.querySelector('[data-end]');

  function updateMinimum() {
    end.min = start.value;
  }

  start.addEventListener('input', updateMinimum);
  updateMinimum();
}

// Older browsers position the open menu against the button that opened it.
function initDropdownFallback() {
  let active = null;

  function closeDropdown() {
    if (!active) return;

    active.menu.hidden = true;
    active.trigger.setAttribute('aria-expanded', 'false');
    active = null;
  }

  function positionDropdown() {
    if (!active) return;

    const { menu, trigger } = active;
    const bounds = trigger.getBoundingClientRect();
    const margin = 8;
    const gap = 4;
    const above = bounds.top - gap - margin;
    const below = window.innerHeight - bounds.bottom - gap - margin;
    menu.style.maxHeight = Math.max(0, above, below) + 'px';

    const fitsBelow = below >= menu.offsetHeight || below >= above;
    const top = fitsBelow ? bounds.bottom + gap : bounds.top - menu.offsetHeight - gap;
    const rightLimit = window.innerWidth - menu.offsetWidth - margin;
    const left = Math.min(bounds.right - menu.offsetWidth, rightLimit);
    menu.style.top = Math.max(margin, top) + 'px';
    menu.style.left = Math.max(margin, left) + 'px';
  }

  for (const trigger of document.querySelectorAll('[popovertarget]')) {
    const id = trigger.getAttribute('popovertarget');
    const menu = document.getElementById(id);
    if (!menu?.matches('.dropdown')) continue;

    if (menu.hasAttribute('popover')) {
      document.body.append(menu);
      menu.removeAttribute('popover');
      menu.classList.add('dropdown--fallback');
      menu.hidden = true;
    }

    trigger.removeAttribute('popovertarget');
    trigger.setAttribute('aria-controls', id);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', () => {
      const alreadyOpen = active?.trigger === trigger;
      closeDropdown();
      if (alreadyOpen) return;

      active = { menu, trigger };
      menu.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      positionDropdown();
      menu.querySelector('a')?.focus();
    });
  }

  document.addEventListener('click', (event) => {
    if (!active) return;
    if (active.trigger.contains(event.target) || active.menu.contains(event.target)) return;
    closeDropdown();
  });
  window.addEventListener('resize', positionDropdown);
  window.addEventListener('scroll', positionDropdown, true);
}

document.querySelectorAll('.sidebar').forEach(initSidebar);
document.querySelectorAll('.accordion').forEach(initAccordion);
document.querySelectorAll('.tag-field').forEach(initTagField);
document.querySelectorAll('[data-date-range]').forEach(initDateRange);
document.querySelectorAll('.otp').forEach(initOtp);

const nativeDropdowns = 'showPopover' in HTMLElement.prototype && CSS.supports('position-area', 'bottom span-all');
if (!nativeDropdowns) initDropdownFallback();
