# Tenant Launcher
<img width="1131" height="561" alt="image" src="https://github.com/user-attachments/assets/a0bfdbbb-2a5d-4cbc-b8b9-2b8b11256a3f" />

Replaces the Microsoft Partner Portal with a keyboard-first launcher: search a customer, pick the tenant, and jump straight to any specified cloud administration center.

Search is fuzzy, so partial names and typos still find the right customer. If you search for another name for the same company and then pick the right tenant, it remembers that name and finds the company directly next time.

## Live preview

https://lauge-heiberg.github.io/tenantlauncher/

The preview opens with made-up sample customers already loaded, so you can try the search and the keyboard navigation straight away. Add `?demo` to the address to get the same on any other host, for example when serving the folder locally. Learned searches and loaded customers are stored in your own browser only.

## Download

Get the latest single-file version here: https://github.com/lauge-heiberg/tenantlauncher/releases/latest

Download `TenantLauncher.html`, save it anywhere and double-click it. There is nothing to install. To make a new release, open the **Actions** tab, choose **Release**, press **Run workflow** and enter a version such as `v1.0.1`. A GitHub Action then builds the file with `node scripts/build-single-file.mjs` and publishes it. Pushing a tag that starts with `v` does the same.

## Running it

There is no build step and no dependencies. Open `index.html` in a browser, then load your `Customers.csv` (or use the sample data). The scripts are plain `<script>` files, so it also works when opened straight from disk.

## Tip: use a separate browser profile

TenantLauncher works best in its own browser profile (Edge or Chrome) that is signed in only with your GDAP / partner account. The portals then open with the right account straight away, without you signing in and out of your normal work account.

In that profile, install an extension that replaces the new tab page or home page, and point it at `TenantLauncher.html`. The launcher then opens every time you open a new tab. For a file on your computer, use its `file:///` address, and in Chrome turn on "Allow access to file URLs" in the extension's details page.

## Keyboard

| Key | What it does |
| --- | --- |
| `/` or `Ctrl+K` | Focus the search box. Typing anywhere also starts a search. |
| `Enter` | Select the tenant and move to the portal tiles. |
| `Ctrl+Enter` | Open the last used portal for the highlighted tenant. |
| `←` `→` `↑` `↓` | Move through all portal tiles. |
| `Enter` / `Space` (on tiles) | Open the portal. |
| `Esc` | Clear the search, or go back to the search box from the tiles. |

The scripts share one global scope, so the order in `index.html` matters. `main.js` must stay last.

## Customers.csv
<img width="1274" height="392" alt="image" src="https://github.com/user-attachments/assets/45d9d44e-8a7b-4e70-ac03-321550cce924" />

Domain can be empty, but the portals that use the domain (Exchange and Teams Admin Center) are then disabled for that customer.
