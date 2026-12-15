const header = document.querySelector("header");
const menu = document.querySelector("#menu");
const links = document.querySelector("nav");
const compact = matchMedia("(max-width:900px)");
function showMenu(open) {
  menu.hidden = !compact.matches;
  links.hidden = compact.matches && !open;
  menu.setAttribute("aria-expanded", String(open));
}
header.classList.add("enhanced");
function resizeMenu() {
  if (compact.matches) header.firstElementChild.append(links);
  else header.querySelector(".pill").before(links);
  showMenu(false);
}
resizeMenu();
compact.addEventListener("change", resizeMenu);
menu.onclick = () => showMenu(links.hidden);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && compact.matches && !links.hidden) {
    showMenu(false);
    menu.focus();
  }
});
document.addEventListener("focusin", (e) => {
  if (!header.contains(e.target)) showMenu(false);
});
function track(type) {
  document.dispatchEvent(new CustomEvent("curvz-action", { detail: type }));
}
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) showMenu(false);
  const a = e.target.closest("a");
  if (!a) return;
  if (a.protocol === "tel:") track("phone");
  else if (a.protocol === "mailto:") track("email");
  else if (a.hostname === "www.google.com") track("directions");
  else if (a.pathname === "/book-appointment/") track("booking");
});
document.querySelectorAll("#treatments details").forEach((item) => {
  item.querySelector("summary").addEventListener("click", () => {
    if (!item.open) track("treatment");
  });
});
const form = document.querySelector("form");
const submit = form.querySelector("button");
const statusText = form.querySelector("[role=status]");
const endpoint = form.dataset.endpoint;
const phone = form.elements.phone;
phone.oninput = () => {
  const digits = phone.value.replace(/\D/g, "").length;
  phone.setCustomValidity(
    phone.value && (digits < 8 || digits > 15) ? "Enter 8 to 15 digits." : "",
  );
};
form.elements.clinic.onchange = () => track("location");
form.elements.interest.onchange = () => track("treatment");
if (endpoint) {
  submit.disabled = false;
  statusText.textContent = "";
} else {
  statusText.textContent =
    "Online enquiries are unavailable. Please call or email the clinic.";
}
form.onsubmit = async (e) => {
  e.preventDefault();
  if (!endpoint || submit.disabled || form.elements.website.value) return;
  phone.oninput();
  if (!form.reportValidity()) return;
  submit.disabled = true;
  submit.setAttribute("aria-busy", "true");
  statusText.textContent = "Sending your enquiry…";
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      body: new FormData(form),
      mode: "same-origin",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok || (await response.json()).received !== true)
      throw Error();
    form.reset();
    submit.textContent = "Enquiry received";
    statusText.textContent =
      "Thank you. The clinic has received your enquiry. No appointment has been booked.";
    track("enquiry-success");
  } catch {
    statusText.textContent =
      "We couldn’t confirm receipt. Please call the clinic or try again.";
    submit.disabled = false;
  } finally {
    submit.removeAttribute("aria-busy");
    statusText.focus();
  }
};
