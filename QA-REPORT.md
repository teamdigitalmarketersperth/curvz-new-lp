# CURVZ • pre-release QA

**Status: browser review incomplete. Hold public release.**

## Completed locally

- Node syntax checks and qa/check.cjs. Checked internal anchor targets, unique IDs, asset references, one H1, preview noindex and two parsed JSON-LD entries.
- Exercised page.js with a mock DOM and fetch. Short phone input and honeypot blocked, in-flight duplicates suppressed, unsuccessful HTTP and missing acknowledgements rejected, confirmed receipt emitted one event. No actual enquiry or booking.
- Calculated contrast for the specified text palette. Dark bronze on white 6.50:1, on pearl 5.81:1, on hero 5.97:1. White on charcoal 13.55:1 and midnight 13.01:1. Rendered states remain unverified.
- Inspected source photographs and a narrow facial crop. Measured font advances with CoreText. Reviewed source order, focus handling, button CSS and mobile sizing in code. No rendered-page sign-off.
- Read the official clinic and booking pages via web research. The appointment page offers both clinics. Live computed CSS, external booking completion, map pins and social destinations were not tested.

## Follow-up on 15 December 2026

The workspace is on an Apple silicon Mac mini, macOS 14.4, Node 26.1.0 and npm 11.13.0. Chrome and Safari are installed. No Edge, Firefox, Playwright browser cache, Playwright MCP or Chrome DevTools MCP was available. Reused existing Playwright 1.66.0, axe-core 4.14.1 and Lighthouse 13.8.0. No installs, security setting changes, submissions or deployment.

### Reproduction from the project directory

Use a Node environment with Playwright, axe-core and Lighthouse available. Run the probes independently.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
./Preview.command
node -e 'require("http").createServer().listen(0,"127.0.0.1")'
curl -sSI http://127.0.0.1:8080/
node qa/browser.cjs
node -e 'require("playwright").webkit.launch().catch(e=>console.log(e.message.split("\n")[0]))'
safaridriver --port 8081
npm ping --fetch-retries=0 --fetch-timeout=3000
node "$(dirname "$(node -p 'require.resolve("lighthouse/package.json")')")/cli/index.js" http://127.0.0.1:8080/ --chrome-flags="--headless" --output=json --output-path=qa/lighthouse.json
```

- Python and Preview.command failed at socket.bind with `PermissionError: [Errno 1] Operation not permitted`. Node with an OS-selected port reported `Error: listen EPERM: operation not permitted 127.0.0.1`. The managed session restricts networking. Port selection cannot fix the permission denial. Curl returned `curl: (7) Failed to connect to 127.0.0.1 port 8080 after 0 ms: Couldn't connect to server`. No server is running.
- Chrome failed with `browserType.launch: Target page, context or browser has been closed` and `process did exit: exitCode=null, signal=SIGABRT`. The macOS crash report confirms EXC_CRASH during startup. An earlier stack involved CoreServices. The precise abort cause remains unconfirmed. The final runner explicitly enables Chromium sandboxing.
- WebKit returned `browserType.launch: Executable doesn't exist at $HOME/Library/Caches/ms-playwright/webkit_mac14_arm64_special-2251/pw_run.sh`. SafariDriver exited 1 without diagnostic text. The temporary native WebView probe exited before returning the document title. npm reported `getaddrinfo ENOTFOUND registry.npmjs.org`.
- Lighthouse returned `Runtime error encountered: waiting for dynamic debugging port in chrome-err.log`. No scores, browser measurements, axe results, screenshots or visual approvals.

### Source changes and review queue

The mobile booking label increased from 12 to 13px. The open menu indicator changed from a dash to a close cross with contrasting focus, hover and expanded states. Mobile header and anchor offsets now account for top safe areas. The sticky CTA remains in the header. Four booking pills, the disabled enquiry pill and circular menu use the shared 9999px rule. This is a source audit only.

Rebuilt dist and compared copied files. Repeated static checks and mocked form tests. Public web reads returned [booking](https://curvz.com.au/book-appointment/), [privacy](https://curvz.com.au/privacy-policy/) and [terms](https://curvz.com.au/terms-and-condition/). Instagram returned an internal error and Facebook limited access. Map destinations, social accounts and external booking completion remain unverified.

The expanded browser runner targets dist. It requests full-page JPEGs at 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1366, 1440, 1536, 1920 and 2560px under qa/captures. It includes 390 and 1440px comparisons using the preserved prior CSS, section and control captures, mobile navigation, sticky header and axe checks. The runner awaits a successful launch. Review crops, composition, spacing, focus, validation, motion, responsive behaviour and button states before approval. Test on real phones and rerun performance checks on served staging. The preview deliberately retains noindex.

## Clinical review

Review [Ahpra guidance](https://www.ahpra.gov.au/Resources/Advertising-hub), [TGA FAQs](https://www.tga.gov.au/products/regulations-all-products/advertising/specialised-advertising-issues-and-topics/advertising-health-services-and-cosmetic-injections-frequently-asked-questions-and-answers) and [Medical Board guidance](https://www.medicalboard.gov.au/Codes-Guidelines-Policies/Cosmetic-medical-and-surgical-procedures-guidelines) with the clinic. Face copy avoids prescription product promotion. Verify device names and purposes, risks and required disclosures, practitioner details, consultation conditions, imagery permissions and ad targeting before launch. No legal or regulatory clearance is implied.
