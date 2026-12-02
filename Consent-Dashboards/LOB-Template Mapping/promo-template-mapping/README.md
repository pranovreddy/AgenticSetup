# Promo Template Mapping (standalone HTML)

Openable demo of the WiselyConsent **Promo Template Mapping** module. No build step — classic scripts so `file://` works.

## How to open

1. Open `index.html` in a browser (double-click or drag into Chrome/Safari/Firefox).
2. Or serve the folder locally, e.g. `python3 -m http.server` from this directory, then visit `http://localhost:8000`.

Default route: `#/inventory`.

## Route map

| Hash | Screen |
|------|--------|
| `#/inventory` | Inventory — charts, tabs, LOB cards / unmapped table |
| `#/inventory?tab=unmapped` | Inventory with Unmapped tab |
| `#/inventory?tab=mapped` | Mapped |
| `#/inventory?tab=pending` | Pending Approval |
| `#/inventory?tab=rejected` | Rejected |
| `#/ai-loading` | AI agent progress (~2.5s) → review |
| `#/ai-review` | AI Template Mapping matcher |
| `#/bulk` | Bulk upload dropzone |
| `#/bulk-validating` | Fake validation progress → result |
| `#/bulk-result` | Valid/error counts + submit |
| `#/history` | Upload history table |

Programmatic navigation: `PTM.navigate('/ai-review')` or `PTM.navigate('/inventory', { tab: 'unmapped' })`.

## File layout

```
promo-template-mapping/
├── index.html          # Shell: sidebar, topbar, #view, toast, sheet, dialog
├── README.md
├── css/
│   └── module.css      # Design tokens + components
└── js/
    ├── data.js         # window.PTM_DATA (LOBs, templates, history)
    ├── store.js        # window.PTM state + helpers + mutations
    ├── router.js       # Hash router → PTM.route / PTM.navigate
    ├── views.js        # Screen renderers into #view
    └── app.js          # Events + PTM.init()
```

Scripts load in that order (no ES modules).

## How to edit data / copy

### Seed templates & LOBs

Edit `js/data.js` → `window.PTM_DATA`:

- **`LOBS`** — id, name, brand, brandColor
- **`TSPS` / `HEADERS` / `LAST_USED_DAYS`** — filter options
- **`TEMPLATES`** — rows with shape:

```js
{
  id, title, sample, header, tsp, confidence,
  assignedLobId,      // null = unmapped
  approved,           // true after map / approve
  regulatorStatus,    // 'none' | 'pending' | 'rejected'
  rejectionReason?, conflictLobName?,
  lastUsed,           // YYYY-MM-DD
  traffic
}
```

Tab placement rules (see `PTM.tabOf` in `store.js`):

- `pending` / `rejected` from `regulatorStatus`
- else unmapped if no `assignedLobId`
- else mapped if approved or high confidence

### Upload history

Edit `PTM_DATA.UPLOAD_HISTORY` in `data.js`.

### Bulk template CSV

`PTM_DATA.BULK_TEMPLATE_CSV` is what “Download template CSV” saves.

### UI copy / labels

Screen titles and button labels live in `js/views.js` (search for `page-title`, button text). Shared chrome (sidebar labels) is in `index.html`.

### Look & feel

Tokens and components: `css/module.css` (`--ai`, `--ai-soft`, `--brand`, cards, chips, cart, matcher, etc.).

## Demo flows

1. **Inventory** → Map Templates → **AI suggested** → wait or Skip → drag templates between LOBs / No Mapping → Send for Approval.
2. **Inventory** → Unmapped → select rows → Map Selected → pick LOB.
3. **Inventory** → Map Templates → **Bulk upload** → choose/drop file → validating → Submit for approval → toast → inventory.
4. Bulk → **Upload history** → Back to Bulk.

## Notes

- State is in-memory only; refresh reseeds from `data.js`.
- Geist fonts load from jsDelivr CDN; offline, the UI falls back to system sans.
