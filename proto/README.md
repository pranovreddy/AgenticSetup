# Prototype build

`python3 build/make.py` builds `build/Agentic_flipcards_with_consent_migration.html`.

Copy that to `../agentic-flipcards-consent-migration.html`. For `../agentic-flipcards-consent-migration-export.html`, add `<style>.proto{display:none!important}</style>` before `</head>` to hide the Prototype menu.

- `src/af.html`: the Agentic setup (flip cards) app; `src/cm.html`: the Consent Migration app embedded in it; `src/va.html`: used by `patch_cm.py`.
- `build/bridge.html`: messages between the two apps.
- `build/acq2.html`: Consent Acquisition home and the Integrations pages (Overview, API, Webhook, SFTP).
- `build/ops.html`: Approvals, GTM Partners, Promo Template Mapping.
- `build/sidebar.py`: the shared sidebar (`fix_nav`).
- `build/make.py`: puts it together, plus the Prototype menu entries.

## Agentic onboarding plus score (copy)

`python3 build/make_score.py` builds `../agentic-onboarding-plus-score.html` from the same sources. It doesn't change the main file:
- the enterprise is THE FUTURE TECH (from Graph Intelligence) instead of SBI, in both apps
- `build/score.html`: the enterprise trust score shown under "KYC details approved", its analysis pop-up, and the dispute form
