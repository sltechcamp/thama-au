THAMA PTY LTD - Employee Registration
GitHub Pages frontend asset separation

FRONTEND FILES (place these in the GitHub Pages repository root)
- index.html  : page structure and form fields
- styles.css  : all page styling
- script.js   : browser-side form logic and PDF generation
- Code.gs     : Google Apps Script backend (deploy separately)

IMPORTANT INTEGRATION NOTE
The supplied script.js is split out of the original Apps Script HTML and still calls
google.script.run for getPdfTemplateBase64() and submitEmployee(). That API is only
available when the page is served by Google Apps Script; it does NOT work from a
GitHub Pages origin. Therefore this asset split is not yet a working GitHub Pages +
Apps Script cross-origin integration. Before publishing on GitHub Pages, replace
those two calls with a supported HTTPS API bridge in Code.gs (including a secure
submission/status flow for uploads). Do not publish this version as a working
registration form until that bridge has been implemented and tested.

GITHUB PAGES
1. Create a GitHub repository, e.g. THAMA-Employee-Registration.
2. Upload index.html, styles.css and script.js to the repository root.
3. Enable Settings > Pages > Deploy from a branch > main > /(root).
4. The site URL will be shown in Settings > Pages.

GOOGLE APPS SCRIPT BACKEND
- Keep Code.gs in a separate Apps Script project.
- Configure spreadsheet ID, EMPLOYEE_DATA folder ID and PDF template file ID.
- Deploy as a Web App executing as the owner.
- The current backend doGet() serves the Apps Script HTML and is not yet a JSON API.

FORM BEHAVIOUR IN THE CURRENT SOURCE
- Mandatory uploads: Photo Identification, Visa, Police Check.
- Photo Identification type: Passport or Driving Licence.
- Other document: optional.
- Accepted types: PDF, PNG, JPG/JPEG. 8 MB per file; 24 MB combined.
- PDF is filled in the browser with pdf-lib.

SECURITY
The form collects TFN, bank details and identity documents. Do not expose these files
or the EMPLOYEE_DATA Drive folder publicly. Add server-side validation, abuse
protection, privacy notice, and a tested cross-origin submission mechanism before
production. A public GitHub Pages site is not a secure place for secrets; never put
API keys or private Drive identifiers that grant access in frontend JavaScript.
