/* Keep the page still while iOS opens/closes the keyboard and native dialogs. */
function createMoneyDialogUI({document, window, render: paint}) {
  let locked = false, pending = false, savedScroll = 0;
  let lastScroll = window.scrollY || 0, interaction = 0, frame = 0;
  const root = document.documentElement;
  const openDialog = () => document.querySelector('dialog[open]');
  const schedule = callback => window.requestAnimationFrame(callback);

  function updateViewport() {
    frame = 0;
    if (!locked) return;
    const viewport = window.visualViewport;
    root.style.setProperty('--money-viewport-height', (viewport?.height || window.innerHeight) + 'px');
    root.style.setProperty('--money-viewport-top', (viewport?.offsetTop || 0) + 'px');
  }
  function viewportChanged() {
    if (locked && !frame) frame = schedule(updateViewport);
  }
  function reconcile() {
    if (openDialog()) {
      if (!locked) {
        savedScroll = lastScroll;
        locked = true;
        root.style.setProperty('--money-scroll-top', -savedScroll + 'px');
        root.classList.add('money-dialog-open');
        document.body.classList.add('money-dialog-open');
      }
      updateViewport();
      return;
    }
    if (!locked) return;
    locked = false;
    if (frame) { window.cancelAnimationFrame(frame); frame = 0; }
    // Never leave an invisible input focused after the dialog is dismissed.
    const active = document.activeElement;
    if (active?.closest?.('dialog:not([open])')) active.blur?.();
    root.classList.remove('money-dialog-open');
    document.body.classList.remove('money-dialog-open');
    for (const name of ['--money-scroll-top', '--money-viewport-height', '--money-viewport-top']) root.style.removeProperty(name);
    if (pending) { pending = false; paint(); }
    window.scrollTo(0, savedScroll);
    const stamp = interaction, restore = savedScroll;
    schedule(() => {
      // Do not move the page after the user starts another action or dialog.
      if (!locked && !openDialog() && stamp === interaction) window.scrollTo(0, restore);
    });
    lastScroll = savedScroll;
  }
  function render() {
    if (openDialog() || locked) { pending = true; return; }
    paint();
  }
  function install() {
    document.addEventListener('pointerdown', () => {
      interaction++;
      if (!locked && !openDialog()) lastScroll = window.scrollY || 0;
    }, true);
    document.addEventListener('keydown', () => { interaction++; }, true);
    document.addEventListener('focusin', () => { if (openDialog()) reconcile(); }, true);
    document.addEventListener('close', reconcile, true);
    window.addEventListener('scroll', () => { if (!locked) lastScroll = window.scrollY || 0; }, {passive: true});
    window.visualViewport?.addEventListener('resize', viewportChanged);
    window.visualViewport?.addEventListener('scroll', viewportChanged);
    window.addEventListener('resize', viewportChanged, {passive: true});
    new window.MutationObserver(reconcile).observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ['open']});
    reconcile();
  }
  return {render, reconcile, install};
}
if (typeof module !== 'undefined') module.exports = {createMoneyDialogUI};
else {
  const moneyDialogUI = createMoneyDialogUI({document, window, render});
  render = moneyDialogUI.render;
  moneyDialogUI.install();
}
