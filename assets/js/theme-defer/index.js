// the parts of the theme, started in the order below, which is all that matters:
// besides core, a part does nothing before it is started and only then begins to
// listen; what the reader sees comes first. a part imports only from core, toast
// and overlay, and learns of everything else by the events of the bus in core

import { ready } from './core.js';
import { initToast } from './toast.js';
import { handleTopbarButtons, initOverlays, initTopbar } from './overlay.js';
import { initArrowHorizontalNav, initArrowVerticalNav, initSwipeHandler } from './keys.js';
import { initMenuScrollbar } from './scrollbar.js';
import { handleLanguageSwitcher, handleMenuSelectKeys, handleVariantSwitcher, handleVersionSwitcher } from './switcher.js';
import { handleHistoryClearer, initHistory, initScrollPositionSaver } from './history.js';
import { initAnchorClipboard, initCodeClipboard } from './clipboard.js';
import { initSortableTables } from './table.js';
import { handleTabs } from './tabs.js';
import { handleExpanders, initDetails } from './details.js';
import { initImage } from './image.js';
import { initMermaid } from './mermaid.js';
import { initOpenapi } from './openapi.js';
import { initSearch } from './search.js';
import { initEdits, initIcons, initOverflowTitle } from './a11y.js';
import { initPrintLinks, initPrintLogo } from './print.js';

ready(function () {
  initTopbar();
  initIcons();
  initArrowVerticalNav();
  initArrowHorizontalNav();
  handleHistoryClearer();
  handleMenuSelectKeys();
  handleLanguageSwitcher();
  handleVariantSwitcher();
  handleVersionSwitcher();
  initMermaid();
  initOpenapi();
  initMenuScrollbar();
  initOverlays();
  initAnchorClipboard();
  initCodeClipboard();
  initSortableTables();
  handleTabs();
  handleExpanders();
  handleTopbarButtons();
  initSwipeHandler();
  initHistory();
  initSearch();
  initImage();
  initDetails();
  initOverflowTitle();
  initScrollPositionSaver();
  initEdits();
  initPrintLinks();
  initPrintLogo();
  initToast();
});
