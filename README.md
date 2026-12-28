# Muskan Noor Operations (version 1)

## Run
1. Install Node.js 22.13 or newer.
2. `npm install` (internet needed once)
3. `npm run build`
4. `npm start`, then open http://localhost:4000 and create your password.

After step 3 it runs offline. All data is in `data.db`; copy that file to back up.

## Structure
- `schema.js`: tables and fields (the database is created from it)
- `server.js`: local API, login, SQLite
- `src/`: React interface

## Working in version 1
Login, sidebar, dashboard, add/edit/delete/search/filter/sort, CSV export, print, duplicate lead check.

## Not built yet
File upload and preview, CSV/Excel import, proposal PDF template, calendar view, notifications, report pages, Excel export, per-date attendance and fee history, AI assistant.
