# Sample downloads (100 rows)

Made by `node build/make_samples.js` with the same generator the prototype uses (`build/dlgen.html`). The formats follow the QA sample files and these Jira tickets.

All consent files use the template headers, with spaces: `Customer Mobile Number, Consent Collection Date, Consent Validity Date, Preferable Language, Channel Preference`. Names follow `SBI_<FileType>_<YYYYMMDD>.csv` (proposed in CO-2504); the uploaded file keeps its original name.

| Where in the product | File | Extra columns | Matches |
| --- | --- | --- | --- |
| Upload: template | consent_upload_template.csv | none | consent_upload_template_10.csv |
| Validation, Summary: Uploaded | sbi_consents_dec.csv | none, values as uploaded | input.csv |
| Validation: AI fix suggestions | SBI_AI_Fix_Suggestions | Error, Suggested Fix | CO-2423, CO-942 |
| Validation: AI fixed file | SBI_AI_Fixed_Records | none, fixed values, dates YYYY-MM-DD | CO-925, CO-897 |
| Validation: Errors (before AI fix) | SBI_Validation_Errors | Error (several joined with "; "); AI-fixable rows included with a description | invalid_user_validation_100.csv, CO-2423 |
| Veracity / Summary: Validation Errors (after AI fix) | SBI_Validation_Errors_After_AI_Fix | Error; only unresolved rows | CO-2399 |
| Validation: Duplicates | SBI_Duplicates | Reason, without file_id | CO-2396 |
| Sankey: Valid Consents | SBI_Valid_Consents | none; blank language becomes ENGLISH, blank channel ALL; includes AI-fixed rows | valid-consents.csv, CO-2400 |
| Veracity: Passed | SBI_Verification_Passed | Status, Reason | combined_veracity.csv |
| Veracity: Failed | SBI_Verification_Failed | Status, Reason (generic text only; no DND_Status) | CO-2437, CO-2107 |
| Submitted for appeal / Sankey: Opted-Out | SBI_Opted_Out_Records | Status, Reason | CO-1754 |
| Summary: Sent for Approval | SBI_Sent_For_Approval | Status, Reason; numeric language codes become names | combined_veracity.csv |
| Sankey: Full Report | SBI_Full_Report | Status, Reason for every row | CO-1754, CO-2504 |
| Acquisition: Download Report | SBI_Acquisition_Report | Status, Reason | same rules as Migration |
| Acquisition: failed validation | SBI_Validation_Errors | Error | |
| Acquisition: appeal tray, API veracity failed | SBI_Verification_Failed | Status, Reason | |
| Acquisition: API opted out | SBI_Opted_Out_Records | Status, Reason | |

Status values: `Passed Verification`, `Failed Verification`, `Opted Out`, `Validation Error`, `Duplicate`, `AI Fixable`, `Valid` (full report only, before veracity).

Error messages are the QA wording from invalid_user_validation_100.csv. The AI-fixable descriptions (country code, leading 0, hidden character, DD/MM/YYYY, time, spreadsheet date number, timestamp, lower-case channel) are my wording; Jira asks for a description but doesn't give the text.
