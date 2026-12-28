/* Let the signature and its still paint before requesting the renderer. */
const EQ = window.EQ;

const quiet = () => new Promise((resolve) => {
  const wait = () => (window.requestIdleCallback ? requestIdleCallback(resolve, { timeout: 900 }) : setTimeout(resolve, 200));
  if (document.readyState === 'complete') wait(); else addEventListener('load', wait, { once: true });
});

if (EQ) {
  let started = false;
  const start = async () => {
    if (started || EQ.reduced.matches) return;
    started = true;
    EQ.reduced.removeEventListener('change', start);
    try {
      await quiet();
      await document.fonts.ready;
      const { boot } = await import('./engine.js');
      boot();
    } catch (error) {
      EQ.scenes = 'off';
      EQ.say('scenes');
      console.info('3D scenes are off:', error.message);
    }
  };
  EQ.reduced.addEventListener('change', start);
  start();
}
