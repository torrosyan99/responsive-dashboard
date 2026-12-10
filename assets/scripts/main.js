// Sidebar
const toggle = document.querySelector('.sidebar-toggle');
const sidebar = document.querySelector('.sidebar');

if (sidebar && toggle) {
  const mobile = matchMedia('(max-width: 768px)');

  function setSidebar(open) {
    sidebar.classList.toggle('is-open', open);
    sidebar.classList.toggle('is-compact', !mobile.matches && !open);
    toggle.setAttribute('aria-expanded', String(open));
  }

  toggle.addEventListener('click', () => setSidebar(!sidebar.classList.contains('is-open')));

  document.querySelector('.sidebar-backdrop')?.addEventListener('click', () => setSidebar(false));

  sidebar.addEventListener('click', (event) => {
    const button = event.target.closest('.accordion__toggle');
    if (!button || sidebar.classList.contains('is-open')) return;

    event.stopPropagation();
    setSidebar(true);
    setAccordion(button, true);
  });

  mobile.addEventListener('change', () => setSidebar(!mobile.matches));
  setSidebar(!mobile.matches);
}

// Accordion
function setPanelExpanded(button, expanded) {
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  button.setAttribute('aria-expanded', String(expanded));
  panel?.classList.toggle('is-collapsed', !expanded);
}

function setAccordion(button, open) {
  const accordion = button.closest('.accordion');

  accordion.querySelectorAll('.accordion__toggle').forEach((item) => {
    if (item.closest('.accordion') !== accordion) return;

    setPanelExpanded(item, item === button && open);
  });
}

document.querySelectorAll('.accordion__toggle').forEach((button) => {
  setPanelExpanded(button, button.getAttribute('aria-expanded') === 'true');
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('.accordion__toggle');
  if (!button || !button.closest('.accordion')) return;

  setAccordion(button, button.getAttribute('aria-expanded') === 'false');
});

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
  const score = value ? Math.max(1, checks.filter(Boolean).length) : 0;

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

document.querySelectorAll('.otp').forEach(initOtp);
