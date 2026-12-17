// the part of the theme that runs parser blocking in the head, and therefore
// before the first paint: the variant is applied, the layout known and the
// selections of the reader restored before anything is drawn; everything that may
// wait for the document lives in theme-defer.
//
// its parts are started in the order below, which is all that matters; they import
// from each other, and put on `window.relearn` only what scripts loaded on their own
// call: theme-defer, the scripts of the variants and the theme's users

import { init as initConfig } from './config.js';
import { init as initStyles } from './styles.js';
import { init as initIcons } from './icons.js';
import { init as initVariant } from './variant.js';
import { init as initTransitions } from './transitions.js';
import { init as initTabs } from './tabs.js';
import { init as initMenu } from './menu.js';
import { init as initRestore } from './restore.js';
import { init as initLayout } from './layout.js';

initConfig();
initStyles();
initIcons();
initVariant();
initTransitions();
initTabs();
initMenu();
initRestore();
initLayout();
