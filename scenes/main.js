/* Starts the 3D scenes once the headline and the lit still are on screen. If anything here fails, the page keeps its stills. */
const EQ = window.EQ;

const quiet = () => new Promise((resolve) => {
  const wait = () => (window.requestIdleCallback ? requestIdleCallback(resolve, { timeout: 900 }) : setTimeout(resolve, 200));
  if (document.readyState === 'complete') wait(); else addEventListener('load', wait, { once: true });
});

if (EQ) {
  quiet()
    .then(() => document.fonts.ready)
    .then(() => import('./engine.js'))
    .then(({ boot }) => boot())
    .catch((error) => { EQ.scenes = 'off'; EQ.say('scenes'); console.info('3D scenes are off:', error.message); });
}
