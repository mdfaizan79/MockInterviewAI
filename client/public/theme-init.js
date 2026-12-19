// Apply the saved theme before first paint to avoid a flash. Dark is the default.
try {
  var saved = localStorage.getItem('theme');
  document.documentElement.classList.add(saved === 'light' ? 'light' : 'dark');
} catch (e) {
  document.documentElement.classList.add('dark');
}

// Load web fonts without blocking first paint (media=print -> all once loaded).
try {
  var fontLink = document.createElement('link');
  fontLink.rel = 'stylesheet';
  fontLink.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=optional';
  fontLink.media = 'print';
  fontLink.onload = function () { this.media = 'all'; };
  document.head.appendChild(fontLink);
} catch (e) {
  // Fonts are progressive enhancement; ignore failures.
}
