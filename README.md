# Tenant Launcher
Replaces the Microsoft Partner Portal with a keyboard-first launcher: search a customer, pick the tenant, and jump straight to any specified cloud administration center.

## Running it

There is no build step and no dependencies. Open `index.html` in a browser, then load your `Customers.csv` (or use the sample data). The scripts are plain `<script>` files, so it also works when opened straight from disk.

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

The scripts share one global scope, so the order in `index.html` matters. `main.js` must stay last.

## Customers.csv
<img width="1274" height="392" alt="image" src="https://github.com/user-attachments/assets/45d9d44e-8a7b-4e70-ac03-321550cce924" />

Domain can be empty, but the portals that use the domain (Exchange and Teams Admin Center) are then disabled for that customer.
