function track(type) {
  document.dispatchEvent(new CustomEvent("curvz-action", { detail: type }));
}
document.addEventListener("click", (e) => {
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

document.querySelectorAll(".catalogue").forEach((section) => {
  const buttons = [...section.querySelectorAll("h3 button")];
  const photos = [...section.querySelectorAll(".treatment-photos img")];
  if (!buttons.length) return;
  let current = 0;

  function selectTreatment(index) {
    buttons.forEach((button, i) => {
      const expanded = i === index;
      const article = button.closest("article");
      const panel = section.querySelector("#" + button.getAttribute("aria-controls"));
      button.setAttribute("aria-expanded", String(expanded));
      if (article) article.classList.toggle("is-active", expanded);
      if (panel) panel.inert = !expanded;
    });
    if (index === -1) return;
    photos.forEach((photo, i) => {
      const active = i === index;
      photo.classList.toggle("previous", i === current && i !== index);
      photo.classList.toggle("active", active);
      photo.setAttribute("aria-hidden", String(!active));
    });
    current = index;
  }

  buttons.forEach((button, index) => {
    button.addEventListener("click", () => {
      selectTreatment(button.getAttribute("aria-expanded") === "true" ? -1 : index);
    });
    button.addEventListener("keydown", (e) => {
      let next = -1;
      if (e.key === "ArrowDown") next = (index + 1) % buttons.length;
      else if (e.key === "ArrowUp")
        next = (index - 1 + buttons.length) % buttons.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = buttons.length - 1;
      if (next === -1) return;
      e.preventDefault();
      buttons[next].focus();
    });
  });

  selectTreatment(0);
});
