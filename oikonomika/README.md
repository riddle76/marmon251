# Marmon251 Money

Personal finance PWA, Greek interface, no build step. Open index.html through HTTPS hosting (GitHub Pages supported).

## iPhone
Open the deployed page in Safari, Share, Add to Home Screen. Open the installed icon before adding personal records.

## Desktop
Use the same page in a browser; on supported browsers use Install App.

## Data
Records are stored only in localStorage (marmon-money-v1) on each browser/origin. No automatic cross-device synchronization. Export JSON from Settings and import on the other device to replace its snapshot. Keep the backup private; never commit it or bank screenshots. If moving from another domain, export there and import on the new domain. Installed iOS apps may use separate storage: import a backup if necessary. Use one primary device to avoid conflicting snapshots.

Default recurring income is salary €1,000 and SEO €600. Edit the persistent monthly amounts from the sidebar (compact bottom panel on mobile), or in Settings. Income defaults never create confirmed receipts. Enter your starting available balance in Settings. Starting balance excludes credit limits and must be measured before the entered movements. Reserved goals are part of, not additional to, that balance.

## Card payments
Enter purchases with first installment month, total financed amount and already-paid installments. Choose the statement month, then record a full card payment. The payment updates all unpaid scheduled installments through that month once; the cash outflow is recorded once. Other statement charges can be included in the full paid amount. Reverse linked payments through Movements before modifying a linked plan; undo newest payments first. This app never makes bank payments.

## Forecast
Uses confirmed cash movements, unpaid recorded bills, installment due dates and manually entered daily spending estimate through the latest expected payday (6 or 26). Missing card dates and daily spending estimates are flagged. Figures are planning estimates, not bank balances or guarantees of savings.

## Verification
Run node --test tests/money.test.cjs from this directory.
