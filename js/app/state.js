'use strict';
/* Element references and app state. */

const els = {
  search: $('search'), list: $('tenantList'), inner: $('tenantInner'), empty: $('tenantEmpty'),
  portals: $('portalList'), card: $('selectedCard'), banner: $('banner'), status: $('status'),
  selSummary: $('selSummary'), count: $('count'), learnedCount: $('learnedCount'), resultInfo: $('resultInfo'),
  panes: $('panes'), splitter: $('splitter'), menu: $('menu'), modalRoot: $('modalRoot'),
  file: $('file'), btnLoad: $('btnLoad'), btnLearned: $('btnLearned'), drop: $('dropOverlay'), portalHint: $('portalHint'),
};
const nf = new Intl.NumberFormat();
const ROW_H = 48;

const state = {
  tenants: [], index: [], entryByKey: new Map(), allResults: [], results: [],
  query: '', cursor: 0, selectedKey: null,
  portals: [], portalCursor: 0, lastPortalId: null,
  aliasMap: new Map(), meta: null, lastLearned: null,
  lastQuery: null, missed: null,   // see trackQuery(): searches that found nothing strong
};
const MISSED_TTL = 3 * 60 * 1000;
let store = null;
