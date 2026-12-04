import { createBackgroundRunner } from './background-runner.js';
import { createChromeBackgroundAdapter, bindChromeListeners } from './chrome-adapter.js';

const runner = createBackgroundRunner(createChromeBackgroundAdapter());
bindChromeListeners(runner, chrome);

runner.ensureForkSetup().catch((err) => console.error('[fork] setup failed', err));
