(() => {
  const structure = document.querySelector('#quote select#structure');
  if (!structure) return;
  document.querySelectorAll('[data-racket-option]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || structure.disabled) return;
      structure.value = link.dataset.racketOption;
      structure.dispatchEvent(new Event('change', { bubbles:true }));
    });
  });
})();
