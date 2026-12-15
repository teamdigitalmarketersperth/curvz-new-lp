# CURVZ consultation page

After cloning, run `node build.cjs` from the repository root. Open [dist/index.html](dist/index.html) directly. On macOS double-click [Preview.command](Preview.command) in Finder or run `./Preview.command`. It serves only dist, requests [port 8080](http://127.0.0.1:8080/), selects another port if occupied and opens the page after verifying HTTP 200 and CURVZ content. Leave the terminal open. Control-C stops the server. Requires Python 3. Localhost was blocked in the authoring sandbox.

Use Node 22+ and run `node qa/check.cjs` then `node build.cjs` after editing. The generated dist folder is a portable noindex build. Keep staging access restricted. For a public build pass the final HTTPS landing directory URL with trailing slash as the first argument to build.cjs. This replaces noindex with the canonical and OG URL and makes the sharing image absolute. Verify the URL and permissions before uploading only dist. Revalidate HTML and cache static assets with ETags. Use immutable caching only after versioning filenames.

## Enquiries

The submit button stays disabled until a clinic-approved same-origin endpoint is configured in the form’s data-endpoint attribute in index.html. Phone, email and the [official booking page](https://curvz.com.au/book-appointment/) are available independently. No backend or credentials were supplied.

Accept multipart POST with name, email, phone, interest, clinic, optional message and empty honeypot website. Validate server-side against the form limits and select options, trim names, validate email and 8–15 phone digits, enforce origin checks, rate limits, duplicate controls and spam filtering. Keep provider credentials on the server. Limit retention and access, avoid payload logging and verify privacy arrangements. Return HTTP 200 with JSON `{"received":true}` only after durable acceptance. No redirects. Any other response or timeout leaves the details for retry. Test with synthetic data on staging before enabling.

Optional document event curvz-action exposes only booking, enquiry-success, phone, email, treatment, location or directions in event.detail. No network tracking is installed. Keep field values, page fragments and health interests out of analytics. Review consent before connecting any service.

## Local tools

Used installed Sharp 0.35.6, sips, CoreText, Prettier 3.10.2, Node and the Codex skill-installer instructions. Reviewed [frontend-design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md), [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), [OpenAI skills](https://github.com/openai/skills), [Playwright MCP](https://github.com/microsoft/playwright-mcp) and [DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp). Applied design guidance manually. No additional skills or global packages installed.

With Chrome installed and playwright and axe-core resolvable by Node, run `node qa/browser.cjs` from this folder. The local versions found were Playwright 1.66.0 and axe-core 4.14.1. See QA-REPORT.md for limitations.
