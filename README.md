# tenantlauncher
Replaces the Microsoft Partner Portal with a keyboard-first launcher: search a customer, pick the tenant, and jump straight to any specified cloud administration center.

## Running it

There is no build step and no dependencies. Open `index.html` in a browser, then load your `Customers.csv` (or use the sample data). The scripts are plain `<script>` files rather than ES modules, so it also works when opened straight from disk.

## Keyboard

| Key | What it does |
| --- | --- |
| `/` or `Ctrl+K` | Focus the search box. Typing anywhere also starts a search. |
| `↑` `↓` | Move through the tenant list. |
| `Enter` | Select the tenant and move to the portal tiles. |
| `Ctrl+Enter` | Open the last used portal for the highlighted tenant. |
| `←` `→` | Move through all portal tiles and wrap around at the ends. |
| `↑` `↓` (on tiles) | Move up and down within the current column and wrap around. |
| `Enter` / `Space` (on tiles) | Open the portal. |
| `Esc` | Clear the search, or go back to the search box from the tiles. |

## Project layout

```
index.html            page markup and the list of scripts, in load order
css/
  styles.css          all styling, light and dark theme
js/
  core/               no DOM access
    constants.js        storage keys and limits
    text.js             text normalisation, tenant identity
    portals.js          portal definitions and URL builder (add portals here)
    csv-parser.js       Customers.csv parsing
    search-index.js     searchable index
    fuzzy-search.js     fuzzy matching
    alias-learner.js    ranking inputs from learned searches
    search-ranking.js   scoring and ordering results
    store.js            localStorage: learned searches and preferences
  app/                DOM and UI
    sample-data.js      built-in sample customers
    dom.js              small DOM helpers
    state.js            element references and app state
    status.js           status line and banner
    tenant-list.js      virtualised tenant list
    selection.js        selecting a tenant, selected-tenant card
    portals-ui.js       portal tiles, opening portals
    keyboard.js         keyboard navigation
    context-menu.js     context menu
    mouse.js            mouse and input events
    splitter.js         resizable panes
    data-loading.js     loading Customers.csv
    modal.js            dialogs, including learned searches
    main.js             start-up
```

The scripts share one global scope, so the order in `index.html` matters. `main.js` must stay last.

## Customers.csv

Three columns, in this order: tenant ID, name, domain. A header row is optional and is skipped if it looks like one. Commas, semicolons and tabs all work as separators.

```
TenantId,Name,Domain
5b1e7a10-1111-4a2b-9c01-000000000004,Contoso Ltd,contoso.onmicrosoft.com
```

Domain can be empty, but the portals that use the domain (Exchange and Teams Admin Center) are then disabled for that customer.
