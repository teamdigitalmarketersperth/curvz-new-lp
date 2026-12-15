// Preview builds stay out of search until a public URL is supplied.
const fs = require("node:fs");
let html = fs.readFileSync("index.html", "utf8");
if (process.argv[2]) {
  const url = new URL(process.argv[2]);
  if (
    url.protocol !== "https:" ||
    url.search ||
    url.hash ||
    url.username ||
    url.password ||
    !url.pathname.endsWith("/")
  )
    throw Error("Use a public HTTPS directory URL ending in /");
  html = html
    .replace(
      '<meta name="robots" content="noindex,nofollow" />',
      `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}">`,
    )
    .replace(
      'content="assets/conversation.webp"',
      `content="${url}assets/conversation.webp"`,
    );
}
fs.mkdirSync("dist", { recursive: true });
fs.cpSync("assets", "dist/assets", { recursive: true });
for (const file of ["page.js", "style.css"])
  fs.copyFileSync(file, "dist/" + file);
fs.writeFileSync("dist/index.html", html);
