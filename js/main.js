document.addEventListener('DOMContentLoaded', function() {
  if (window.Game && typeof window.Game.init === 'function') {
    window.Game.init();
  } else {
    console.error('Game engine not loaded properly');
  }
});