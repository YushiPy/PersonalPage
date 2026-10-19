const root = document.documentElement;
const header = document.querySelector('.site-header');
const themeToggle = document.getElementById('theme-toggle');
const menuToggle = document.getElementById('menu-toggle');
const siteNav = document.getElementById('site-nav');

// Theme: follow the system until the visitor picks one.
function currentTheme() {
  if (root.dataset.theme) return root.dataset.theme;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

themeToggle.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  try { localStorage.setItem('personalpage-theme', next); } catch (_) { /* storage unavailable */ }
});

// Mobile menu
function setMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  siteNav.classList.toggle('is-open', open);
}
menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
siteNav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

// Header border once the page scrolls
const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Highlight the section in view
const navLinks = [...siteNav.querySelectorAll('a')];
const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${entry.target.id}`));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach((s) => sectionObserver.observe(s));

// Gentle reveal for content blocks, and draw the campus tour when it scrolls in
const revealTargets = document.querySelectorAll('.research-intro, .results, .research-lower, .project, .also, .teach, .about, .contact-inner');
revealTargets.forEach((el) => el.classList.add('reveal'));
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    revealObserver.unobserve(entry.target);
  });
}, { rootMargin: '0px 0px -8% 0px' });
revealTargets.forEach((el) => revealObserver.observe(el));

const uspSvg = document.querySelector('.usp-svg');
if (uspSvg) {
  new IntersectionObserver((entries, obs) => {
    if (entries[0].isIntersecting) {
      setTimeout(() => uspSvg.classList.add('is-drawn'), 250);
      obs.disconnect();
    }
  }, { threshold: 0.35 }).observe(uspSvg);
}

document.getElementById('year').textContent = new Date().getFullYear();
