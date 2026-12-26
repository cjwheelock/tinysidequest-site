// Shows the buy bar only while no other buy button is in sight.
(() => {
  'use strict';
  const bar = document.querySelector('.stick'), seen = new Set();
  if (!bar || !('IntersectionObserver' in window)) return;
  const watch = new IntersectionObserver(entries => {
    entries.forEach(entry => seen[entry.isIntersecting ? 'add' : 'delete'](entry.target));
    bar.toggleAttribute('data-off', seen.size > 0);
  });
  document.querySelectorAll('main .cta').forEach(button => watch.observe(button));
})();
