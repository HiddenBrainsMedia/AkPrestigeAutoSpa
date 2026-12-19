// AK Prestige Auto Spa website (rebuilt 2026-12-18)
document.documentElement.classList.add("js");

const PHONE = "+15302475012";
const EMAIL = "akprestigeautospa@gmail.com";

// ---------------------------------------------------------------
// BEFORE / AFTER PHOTOS
// Put photos in the "assets" folder, then add one line per car here:
//   { before: "assets/civic-before.jpg", after: "assets/civic-after.jpg", caption: "Deep Interior Detail, Honda Civic" },
// While this list is empty, the three stock pictures are shown instead.
// ---------------------------------------------------------------
const BEFORE_AFTER = [
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// ---------- Header: darker once you scroll ----------
const header = $("#header");
const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 20);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---------- Phone menu ----------
const menuToggle = $("#menuToggle");
const nav = $("#nav");
function setMenu(open) {
    nav.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
menuToggle.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
$$("a", nav).forEach(link => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", e => { if (e.key === "Escape") { setMenu(false); closeDialog(); } });

$("#year").textContent = new Date().getFullYear();

// ---------- Fade sections in as you scroll ----------
if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(el => observer.observe(el));
} else {
    $$(".reveal").forEach(el => el.classList.add("visible"));
}

// ---------- Vehicle size: update every price ----------
const SIZE_NAMES = ["Sedan", "Truck", "SUV"];
let currentSize = 0;

function setSize(size, fromForm = false) {
    currentSize = size;
    $$("#sizePicker button").forEach(button => {
        const active = Number(button.dataset.size) === size;
        button.classList.toggle("active", active);
        button.setAttribute("aria-checked", String(active));
    });
    $$(".price[data-prices]").forEach(price => {
        const value = price.dataset.prices.split(",")[size];
        price.classList.add("flash");
        setTimeout(() => { price.textContent = "$" + value; price.classList.remove("flash"); }, 150);
    });
    if (!fromForm) {
        F.vehicleType.value = String(size);
        updateEstimate();
    }
}
$$("#sizePicker button").forEach(button =>
    button.addEventListener("click", () => setSize(Number(button.dataset.size))));

// ---------- Service tabs ----------
$$("#serviceTabs button").forEach(tab => {
    tab.addEventListener("click", () => {
        const filter = tab.dataset.filter;
        $$("#serviceTabs button").forEach(t => {
            t.classList.toggle("active", t === tab);
            t.setAttribute("aria-selected", String(t === tab));
        });
        $$("#serviceGrid .service-card").forEach(card => {
            card.classList.toggle("hidden", filter !== "all" && card.dataset.type !== filter);
        });
    });
});

// ---------- Booking form ----------
const form = $("#bookingForm");
const F = form.elements; // the form's fields, by name
const errorBox = $("#formError");

// "Book This Detail" buttons fill in the service and vehicle size
$$(".card-button[data-service]").forEach(button => {
    button.addEventListener("click", () => {
        F.service.value = button.dataset.service;
        F.vehicleType.value = String(currentSize);
        F.service.classList.remove("invalid");
        F.vehicleType.classList.remove("invalid");
        updateEstimate();
    });
});

F.vehicleType.addEventListener("change", () => {
    if (F.vehicleType.value !== "") setSize(Number(F.vehicleType.value), true);
    updateEstimate();
});
["change", "input"].forEach(type => form.addEventListener(type, e => {
    e.target.classList?.remove("invalid");
    if (e.target !== F.vehicleType) updateEstimate();
}));

function selectedOption(select) { return select.options[select.selectedIndex]; }

function chosenAddons() {
    return $$('input[name="addon"]:checked', form).map(box => ({
        name: box.value,
        price: box.dataset.price ? Number(box.dataset.price) : null,
    }));
}

// Works out the price shown in the "Your estimate" box
function getEstimate() {
    const service = selectedOption(F.service);
    const town = selectedOption(F.town);
    const size = F.vehicleType.value === "" ? null : Number(F.vehicleType.value);
    const lines = [];
    let total = 0;
    let monthly = null;
    let complete = true;

    if (!F.service.value) return null;

    if (service.dataset.prices) {
        if (size === null) {
            lines.push("Choose your vehicle type for the exact price");
            complete = false;
        } else {
            const price = Number(service.dataset.prices.split(",")[size]);
            total += price;
            lines.push(`${service.value} (${SIZE_NAMES[size]}): $${price}`);
        }
    } else if (service.dataset.monthly) {
        monthly = Number(service.dataset.monthly);
        lines.push(`${service.value}: $${monthly}/month`);
    } else {
        lines.push("We'll recommend the right detail for your vehicle");
        complete = false;
    }

    if (F.town.value) {
        const fee = town.dataset.fee;
        if (fee === "") { lines.push("Travel: we'll quote it"); complete = false; }
        else if (Number(fee) === 0) lines.push("Travel (Redding): free");
        else if (monthly !== null) lines.push(`Travel (${town.value}): we'll confirm`);
        else { total += Number(fee); lines.push(`Travel (${town.value}): $${fee}`); }
    }

    chosenAddons().forEach(addon => {
        if (addon.price !== null) {
            if (monthly !== null) lines.push(`${addon.name}: $${addon.price} (members save 10%)`);
            else { total += addon.price; lines.push(`${addon.name}: $${addon.price}`); }
        } else {
            lines.push(`${addon.name}: priced by condition`);
            complete = false;
        }
    });

    let headline;
    if (monthly !== null) headline = `$${monthly}/mo`;
    else if (total > 0) headline = (complete ? "$" : "From $") + total;
    else headline = "We'll quote it";
    return { headline, lines };
}

function updateEstimate() {
    const estimate = getEstimate();
    $("#estimateTotal").textContent = estimate ? estimate.headline : "Pick a service";
    $("#estimateLines").textContent = estimate
        ? estimate.lines.join("\n")
        : "Your price shows up here as you fill out the form.";
}

function formatDate(value) {
    if (!value) return "";
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function buildMessage() {
    const estimate = getEstimate();
    const size = F.vehicleType.value === "" ? "" : SIZE_NAMES[Number(F.vehicleType.value)];
    const addons = chosenAddons().map(a => a.name).join(", ");
    const parts = [
        "Hi AK Prestige! I'd like to book a detail.",
        "",
        `Name: ${F.name.value.trim()}`,
        `Phone: ${F.phone.value.trim()}`,
        `Vehicle: ${F.vehicle.value.trim()} (${size})`,
        `Location: ${F.town.value}`,
        `Service: ${F.service.value}`,
    ];
    if (addons) parts.push(`Add-ons: ${addons}`);
    if (F.date.value) parts.push(`Preferred day: ${formatDate(F.date.value)}`);
    parts.push(`Preferred time: ${F.time.value || "Any time"}`);
    if (estimate) parts.push(`Website estimate: ${estimate.headline}`);
    const note = F.message.value.trim();
    if (note) parts.push("", note);
    return parts.join("\n");
}

function validate() {
    const required = [F.name, F.phone, F.vehicle, F.vehicleType, F.town, F.service];
    const missing = required.filter(field => !field.value.trim());
    required.forEach(field => field.classList.toggle("invalid", missing.includes(field)));
    if (missing.length) {
        errorBox.textContent = "Please fill in the highlighted fields.";
        missing[0].focus();
        return false;
    }
    if (F.date.value) {
        const [y, m, d] = F.date.value.split("-").map(Number);
        const day = new Date(y, m - 1, d).getDay();
        if (day === 0 || day === 6) {
            F.date.classList.add("invalid");
            errorBox.textContent = "We're closed on weekends. Please pick a day from Monday to Friday.";
            F.date.focus();
            return false;
        }
    }
    if (F.phone.value.replace(/\D/g, "").length < 10) {
        F.phone.classList.add("invalid");
        errorBox.textContent = "Please enter a phone number with area code so we can text you back.";
        F.phone.focus();
        return false;
    }
    errorBox.textContent = "";
    return true;
}

function canText() {
    const ua = navigator.userAgent;
    return /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function smsLink(message) {
    // "?&body=" works on both iPhone and Android
    return `sms:${PHONE}?&body=${encodeURIComponent(message)}`;
}

// Emails the request to the business through FormSubmit (free form-to-email service).
async function emailRequest(message) {
    const size = F.vehicleType.value === "" ? "" : SIZE_NAMES[Number(F.vehicleType.value)];
    const estimate = getEstimate();
    const data = {
        _subject: `New booking request: ${F.name.value.trim()} - ${F.service.value}`,
        _template: "table",
        _captcha: "false",
        "Name": F.name.value.trim(),
        "Phone": F.phone.value.trim(),
        "Vehicle": `${F.vehicle.value.trim()} (${size})`,
        "Location": F.town.value,
        "Service": F.service.value,
        "Add-ons": chosenAddons().map(a => a.name).join(", ") || "None",
        "Preferred day": F.date.value ? formatDate(F.date.value) : "Not chosen",
        "Preferred time": F.time.value || "Any time",
        "Website estimate": estimate ? estimate.headline : "",
        "Notes": F.message.value.trim() || "None",
        "Full message": message,
        _honey: F._honey.value,
    };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
        const response = await fetch(`https://formsubmit.co/ajax/${EMAIL}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify(data),
            signal: controller.signal,
        });
        const result = await response.json().catch(() => ({}));
        return response.ok && String(result.success) === "true";
    } catch {
        return false;
    } finally {
        clearTimeout(timer);
    }
}

const submitButton = $(".form-button");
form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!validate()) return;
    const message = buildMessage();
    const phone = F.phone.value.trim();

    submitButton.disabled = true;
    submitButton.textContent = "Sending…";
    const sent = await emailRequest(message);
    submitButton.disabled = false;
    submitButton.textContent = "Send My Booking Request";

    if (sent) {
        openSuccess(phone, message);
        form.reset();
        updateEstimate();
    } else if (canText()) {
        // Email didn't go through: fall back to a text message
        window.location.href = smsLink(message);
    } else {
        openDialog(message);
    }
});

// ---------- Dialogs ----------
const dialog = $("#textDialog");
const dialogMessage = $("#dialogMessage");
const successDialog = $("#successDialog");
let lastFocus = null;

function openSuccess(phone, message) {
    lastFocus = document.activeElement;
    $("#successPhone").textContent = phone;
    const textToo = $("#successText");
    textToo.href = smsLink(message);
    textToo.hidden = !canText();
    successDialog.hidden = false;
    $("#successClose").focus();
}
function openDialog(message) {
    lastFocus = document.activeElement;
    dialogMessage.value = message;
    $("#dialogEmail").href = `mailto:${EMAIL}?subject=${encodeURIComponent("Detail booking request")}&body=${encodeURIComponent(message)}`;
    $("#copyButton").textContent = "Copy Message";
    dialog.hidden = false;
    $("#copyButton").focus();
}
function closeDialog() {
    if (dialog.hidden && successDialog.hidden) return;
    dialog.hidden = true;
    successDialog.hidden = true;
    lastFocus?.focus();
}
$("#dialogClose").addEventListener("click", closeDialog);
$("#successClose").addEventListener("click", closeDialog);
[dialog, successDialog].forEach(d => d.addEventListener("click", e => { if (e.target === d) closeDialog(); }));
$("#copyButton").addEventListener("click", async () => {
    try {
        await navigator.clipboard.writeText(dialogMessage.value);
    } catch {
        dialogMessage.select();
        document.execCommand("copy");
    }
    $("#copyButton").textContent = "Copied ✓";
});

// ---------- Before / after sliders ----------
if (BEFORE_AFTER.length) {
    const grid = $("#compareGrid");
    BEFORE_AFTER.forEach(item => {
        const figure = document.createElement("figure");
        figure.className = "compare reveal visible";
        figure.innerHTML = `
            <div class="compare-frame">
                <img src="${item.after}" alt="After: ${item.caption || "detailed vehicle"}" loading="lazy">
                <img class="compare-before" src="${item.before}" alt="Before: ${item.caption || "vehicle"}" loading="lazy">
                <span class="compare-line"></span>
                <span class="compare-tag before">BEFORE</span>
                <span class="compare-tag after">AFTER</span>
                <input class="compare-range" type="range" min="0" max="100" value="50" aria-label="Slide to compare before and after">
            </div>
            ${item.caption ? `<figcaption>${item.caption}</figcaption>` : ""}`;
        const frame = $(".compare-frame", figure);
        $(".compare-range", figure).addEventListener("input", e => frame.style.setProperty("--pos", e.target.value + "%"));
        grid.appendChild(figure);
    });
    $("#stockGallery").hidden = true;
    $("#galleryHint").textContent = "Real results from our customers. Drag the slider to see the difference.";
}

// No booking requests for days that have already passed
const today = new Date();
F.date.min = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");

updateEstimate();
