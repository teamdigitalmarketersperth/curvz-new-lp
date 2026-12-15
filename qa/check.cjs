const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const html = fs.readFileSync("index.html", "utf8");
const all = (re) => [...html.matchAll(re)].map((m) => m[1]);
const ids = all(/ id="([^"]+)"/g);
assert.equal(new Set(ids).size, ids.length);
assert.equal(all(/<h1(>)/g).length, 1);
assert(html.includes("noindex,nofollow"));
for (const href of all(/(?:href|src)="([^"]+)"/g)) {
  if (href.startsWith("#")) assert(ids.includes(href.slice(1)), href);
  else if (!/^(https:|tel:|mailto:)/.test(href))
    assert(fs.existsSync(href), href);
}
for (const asset of all(/(assets\/[\w.-]+)/g))
  assert(fs.existsSync(asset), asset);
assert.equal(JSON.parse(all(/ld\+json">([\s\S]*?)<\/script>/g)[0]).length, 2);
function luminance(hex) {
  return hex.match(/../g).reduce((sum, s, i) => {
    let v = parseInt(s, 16) / 255;
    return (
      sum +
      [0.2126, 0.7152, 0.0722][i] *
        (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    );
  }, 0);
}
for (const bg of ["ffffff", "f2f2f4", "f7f5f2"]) {
  for (const color of ["895020", "2c2e35", "4e4e4e", "2e2f47", "623918"]) {
    const ratio = (luminance(bg) + 0.05) / (luminance(color) + 0.05);
    assert(ratio >= 4.5);
    console.log(bg, color, ratio.toFixed(2));
  }
}
async function test() {
  const noop = () => {};
  const button = { setAttribute: noop, removeAttribute: noop };
  const status = { focus: noop };
  const phone = {
    setCustomValidity(s) {
      this.error = s;
    },
  };
  const form = {
    dataset: { endpoint: "/mock" },
    elements: { phone, interest: {}, clinic: {}, website: {} },
    querySelector: (s) => (s === "button" ? button : status),
    reportValidity: () => !phone.error,
    reset: noop,
  };
  const el = {
    classList: { add: noop },
    querySelector: () => ({ before: noop }),
    setAttribute: noop,
  };
  const events = [];
  let calls = 0,
    reply;
  vm.runInNewContext(fs.readFileSync("page.js", "utf8"), {
    document: {
      querySelector: (s) => (s === "form" ? form : el),
      querySelectorAll: () => [],
      addEventListener: noop,
      dispatchEvent: (e) => events.push(e.type),
    },
    matchMedia: () => ({ addEventListener: noop }),
    FormData: class {},
    CustomEvent: class {
      constructor(_, options) {
        this.type = options.detail;
      }
    },
    AbortSignal,
    fetch: async () => {
      calls++;
      return reply;
    },
  });
  const send = () => form.onsubmit({ preventDefault: noop });
  phone.value = "12      ";
  await send();
  assert.equal(calls, 0);
  phone.value = "+61 400 000 000";
  form.elements.website.value = "bot";
  await send();
  assert.equal(calls, 0);
  form.elements.website.value = "";
  for (reply of [{ ok: false }, { ok: true, json: async () => ({}) }]) {
    await send();
    assert.match(status.textContent, /couldn’t/);
    assert(!button.disabled);
  }
  reply = { ok: true, json: async () => ({ received: true }) };
  const pending = send();
  assert(button.disabled);
  assert.match(status.textContent, /Sending/);
  await send();
  await pending;
  assert.equal(calls, 3);
  assert.deepEqual(events, ["enquiry-success"]);
  assert.match(status.textContent, /received/);
  console.log("Static and mock checks passed");
}
test();
