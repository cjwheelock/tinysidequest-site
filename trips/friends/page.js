(() => {
  'use strict';
  const replies = ['Bold. Now find a friend who disagrees.', 'Correct. Tell the group chat.', 'Wow. They need to hear this in person.'];
  document.querySelectorAll('.pick').forEach((group, n) => {
    const reply = group.nextElementSibling, all = [...group.querySelectorAll('button')];
    all.forEach(button => button.addEventListener('click', () => {
      all.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      reply.textContent = replies[n % replies.length];
    }));
  });
})();
