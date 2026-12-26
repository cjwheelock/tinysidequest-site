(() => {
  'use strict';
  document.querySelectorAll('.game').forEach(game => game.querySelectorAll('.scene button').forEach(button => button.addEventListener('click', () => {
    game.querySelectorAll('[data-find="' + button.dataset.find + '"]').forEach(b => b.setAttribute('aria-pressed', 'true'));
    game.querySelector('li[data-item="' + button.dataset.find + '"]').classList.add('found');
    const left = game.querySelectorAll('li:not(.found)').length;
    game.querySelector('.count').textContent = left ? left + ' to go!' : 'You found them all! The real quests are even better.';
  })));
})();
