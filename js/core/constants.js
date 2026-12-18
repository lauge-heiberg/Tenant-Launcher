'use strict';
/* Storage keys and limits shared by the whole app. */

const STORAGE_KEY = 'tenantlauncher.v1';              // learned aliases + preferences
const CUSTOMERS_KEY = 'tenantlauncher.customers.v1';  // cached copy of the imported CSV
const SCHEMA_VERSION = 1;
const MIN_ALIAS_LEN = 2;
const MAX_ALIASES_PER_TENANT = 30;
const MAX_ASSOCIATIONS = 5000;
const DAY_MS = 86400000;
const GUID_RE = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
