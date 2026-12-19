// Apply the saved theme before first paint to avoid a flash. Dark is the default.
try {
  var saved = localStorage.getItem('theme');
  document.documentElement.classList.add(saved === 'light' ? 'light' : 'dark');
} catch (e) {
  document.documentElement.classList.add('dark');
}
