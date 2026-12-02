# Oxaide Google Sheets Formulas (`=OXAIDE_UEN`, `=OXAIDE_STATUS`, `=OXAIDE_GST`)

Verify Singapore ACRA UENs and IRAS GST status directly inside Google Sheets without leaving your vendor or invoice workbook.

## 60-second setup

1. Open your Google Sheet and go to **Extensions -> Apps Script**.
2. Copy the contents of [`Code.gs`](./Code.gs) into the editor and click **Save**.
3. Reload your Google Sheet. A new **Oxaide SG** menu appears in the top bar.
4. Click **Oxaide SG -> Set API Key** and paste your free Bearer key from [oxaide.com/developers](https://oxaide.com/developers) (50 free calls/month, no credit card; US$49/mo for 2,500 calls).

## Available formulas

| Formula | Output |
|---|---|
| `=OXAIDE_UEN("196800306E")` | Spills 5 columns: Name, ACRA Status, Entity Type, Registration Date, GST Status |
| `=OXAIDE_NAME("196800306E")` | Official ACRA registered name |
| `=OXAIDE_STATUS("196800306E")` | Live Company, Struck Off, Dissolved, etc. |
| `=OXAIDE_GST("196800306E")` | `REGISTERED`, `NOT_FOUND`, or `UNCHECKED` |

Results are cached per user for 6 hours so recalculating your sheet does not burn extra API calls.

## One-time spreadsheet check (no script needed)

If you just want to upload a supplier CSV once before GST filing without installing a script or subscribing to the API, use [oxaide.com/tools/batch-check](https://oxaide.com/tools/batch-check) (preview 5 UENs free; US$19 one-time for up to 500 UENs).
