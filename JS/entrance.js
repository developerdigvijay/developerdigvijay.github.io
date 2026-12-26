// Once skipped or interrupted, the entrance stays off until the next page load.
(() => {
    const skip = window.matchMedia('(prefers-reduced-motion: reduce), print');
    const skipEntrance = () => document.documentElement.classList.add('skip-entrance');

    if (skip.matches) skipEntrance();
    else skip.addEventListener('change', skipEntrance, { once: true });
})();
