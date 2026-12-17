/* ==========================================================
   RERE FOOD - script.js
   ========================================================== */

/* ---------- PENGATURAN (edit di sini) ---------- */

// Nomor WhatsApp admin: awali 62, tanpa +, 0, atau spasi. Contoh: "6281234567890"
const WA_NUMBER = "6285600501600";

// Tampilan nomor admin di footer (placeholder)
const WA_DISPLAY = "0856-0050-1600";

// Media sosial RERE FOOD (url = alamat profil, username = teks yang ditampilkan)
const SOCIALS = {
  instagram: { url: "https://www.instagram.com/azfiandra_s", username: "RERE FOOD" },
  tiktok:    { url: "https://www.tiktok.com/@azfiandra._s", username: "RERE FOOD" },
};

// Daftar produk. Tiap produk punya "options" (pilihan harga).
// Satu opsi = produk dijual satuan; lebih dari satu opsi = pelanggan memilih (contoh: Sosis Solo isi 3 / isi 5).
// label: nama pilihan (kosongkan jika tidak ada), unit: satuan jual, price: harga dalam Rupiah.
const PRODUCTS = [
  { id: "makaroni-schotel", name: "Makaroni Schotel", description: "Makaroni schotel dengan saus gurih pedas dan taburan keju di atasnya, dikemas per porsi dalam wadah aluminium foil.", image: "images/makaroni-schotel.jpg",
    options: [{ label: "", unit: "porsi", price: 4000 }] },
  { id: "spaghetti-brulee", name: "Spaghetti Brulee", description: "Spaghetti dengan lapisan krim keju di atasnya dan taburan parsley, dikemas per porsi dalam wadah aluminium foil.", image: "images/spaghetti-brulee.jpg",
    options: [{ label: "", unit: "porsi", price: 4000 }] },
  { id: "risol-mayo", name: "Risol Mayo", description: "Risol bersalut tepung roti, dengan isian telur dan sosis. Tersedia siap santap (digoreng keemasan) atau frozen (belum digoreng).", image: "images/risol-mayo.jpg",
    options: [{ label: "", unit: "porsi", price: 2500 }] },
  { id: "sosis-solo", name: "Sosis Solo", description: "Sosis solo gulung, tersedia dalam paket isi 3 dan isi 5. Tersedia siap santap (digoreng keemasan) atau frozen (belum digoreng).", image: "images/sosis-solo.jpg",
    options: [{ label: "Isi 3", unit: "paket", price: 10000 }, { label: "Isi 5", unit: "paket", price: 15000 }] },
];

/* ---------- Helper ---------- */
const $ = (sel) => document.querySelector(sel);
const rupiah = (n) => "Rp " + n.toLocaleString("id-ID");
const escapeHTML = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Keranjang disimpan di memori: { idProduk: jumlah }
let cart = {};

/* ---------- Notifikasi ---------- */
let toastTimer;
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("is-show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-show"), 2200);
}

/* ---------- 1. Tampilkan produk ---------- */
function renderProducts() {
  $("#product-list").innerHTML = PRODUCTS.map((p) => {
    const first = p.options[0];
    // Pilihan isi (hanya muncul jika produk punya lebih dari satu opsi)
    const opts = p.options.length > 1
      ? `<div class="options" role="group" aria-label="Pilihan ${escapeHTML(p.name)}">` +
        p.options.map((o, i) => `<button type="button" class="opt${i === 0 ? " is-selected" : ""}" data-opt="${p.id}|${i}" aria-pressed="${i === 0}">${escapeHTML(o.label)}</button>`).join("") +
        `</div>`
      : "";
    return `
    <article class="card reveal">
      <div class="card__img img-box">
        <img src="${p.image}" alt="${escapeHTML(p.name)}">
        <span class="img-box__label">${p.image}</span>
      </div>
      <div class="card__body">
        <h3>${escapeHTML(p.name)}</h3>
        <p>${escapeHTML(p.description)}</p>
        ${opts}
        <div class="card__price"><span class="price-value">${rupiah(first.price)}</span> <small class="price-unit">/ ${first.unit}</small></div>
        <button class="btn btn--primary btn--block" data-add="${p.id}|0">Tambah ke Keranjang</button>
      </div>
    </article>`;
  }).join("");

  // Placeholder jika foto belum ada
  document.querySelectorAll(".img-box img").forEach(watchImage);
}

function watchImage(img) {
  const markMissing = () => img.parentElement.classList.add("no-img");
  img.addEventListener("error", markMissing);
  if (img.complete && img.naturalWidth === 0) markMissing();
}

/* ---------- 2. Logika keranjang ---------- */
const findProduct = (id) => PRODUCTS.find((p) => p.id === id);

// Ubah kunci "id|nomorOpsi" menjadi data baris (nama, harga, satuan)
function resolveLine(key) {
  const [id, idx] = key.split("|");
  const p = findProduct(id);
  const o = p.options[Number(idx)];
  return {
    key,
    name: o.label ? `${p.name} (${o.label.toLowerCase()})` : p.name,
    price: o.price,
    unit: o.unit,
  };
}

function addToCart(key) {
  cart[key] = (cart[key] || 0) + 1;
  renderCart();
  showToast(`${resolveLine(key).name} ditambahkan ke keranjang`);
  const btn = $("#open-cart");
  btn.classList.remove("bump");
  void btn.offsetWidth;            // restart animasi
  btn.classList.add("bump");
}

function changeQty(key, delta) {
  cart[key] = (cart[key] || 0) + delta;
  if (cart[key] <= 0) delete cart[key];
  renderCart();
}

function removeFromCart(key) {
  delete cart[key];
  renderCart();
}

// Hitung isi keranjang: daftar baris, jumlah item, total harga
function getCartData() {
  const lines = Object.keys(cart).map((key) => {
    const line = resolveLine(key);
    return { ...line, qty: cart[key], subtotal: line.price * cart[key] };
  });
  return {
    lines,
    totalQty: lines.reduce((sum, l) => sum + l.qty, 0),
    totalPrice: lines.reduce((sum, l) => sum + l.subtotal, 0),
  };
}

function renderCart() {
  const { lines, totalQty, totalPrice } = getCartData();

  $("#cart-count").textContent = totalQty;
  $("#cart-qty").textContent = totalQty;
  $("#cart-total").textContent = rupiah(totalPrice);

  $("#cart-items").innerHTML = lines.length
    ? lines.map((l) => `
      <div class="cart-item">
        <div class="cart-item__name">${escapeHTML(l.name)}</div>
        <div class="cart-item__sub">${rupiah(l.subtotal)}</div>
        <div class="cart-item__meta">${rupiah(l.price)} / ${l.unit}</div>
        <div class="cart-item__ctrl">
          <button class="qty-btn" data-dec="${l.key}" aria-label="Kurangi ${escapeHTML(l.name)}">&minus;</button>
          <strong>${l.qty}</strong>
          <button class="qty-btn" data-inc="${l.key}" aria-label="Tambah ${escapeHTML(l.name)}">+</button>
          <button class="qty-btn qty-btn--del" data-del="${l.key}" aria-label="Hapus ${escapeHTML(l.name)}"><i class="fa-solid fa-trash-can"></i></button>
        </div>
      </div>`).join("")
    : '<p class="cart__empty">Keranjang masih kosong.<br>Yuk pilih menu favoritmu!</p>';
}

/* ---------- 3. Buka / tutup keranjang & checkout ---------- */
const cartPanel = $("#cart");
const overlay = $("#overlay");
const modal = $("#checkout-modal");

function openCart() {
  cartPanel.classList.add("is-open");
  cartPanel.setAttribute("aria-hidden", "false");
  overlay.hidden = false;
}
function closeCart() {
  cartPanel.classList.remove("is-open");
  cartPanel.setAttribute("aria-hidden", "true");
  overlay.hidden = true;
}

function openCheckout() {
  if (getCartData().totalQty === 0) { showToast("Keranjang masih kosong"); return; }
  closeCart();
  renderSummary();
  modal.hidden = false;
  $("#f-nama").focus();
}
function closeCheckout() { modal.hidden = true; }

function renderSummary() {
  const { lines, totalPrice } = getCartData();
  $("#checkout-summary").innerHTML =
    lines.map((l) => `<div><span>${escapeHTML(l.name)} x${l.qty}</span><span>${rupiah(l.subtotal)}</span></div>`).join("") +
    `<div class="total"><span>Total</span><span>${rupiah(totalPrice)}</span></div>`;
}

/* ---------- 4. Validasi & kirim ke WhatsApp ---------- */
function setError(field, message) {
  const el = document.querySelector(`[data-error-for="${field}"]`);
  if (!el) return;
  el.textContent = message;
  el.closest(".field").classList.toggle("has-error", Boolean(message));
}

function validateForm(data) {
  let valid = true;
  setError("nama", ""); setError("wa", ""); setError("alamat", "");

  if (!data.nama) { setError("nama", "Nama wajib diisi."); valid = false; }

  const digits = data.wa.replace(/[\s-]/g, "");
  if (!data.wa) { setError("wa", "Nomor WhatsApp wajib diisi."); valid = false; }
  else if (!/^\+?\d{9,15}$/.test(digits)) { setError("wa", "Gunakan angka saja, 9-15 digit."); valid = false; }

  if (!data.alamat) { setError("alamat", "Alamat pengiriman wajib diisi."); valid = false; }
  return valid;
}

function buildWhatsAppMessage(data) {
  const { lines, totalPrice } = getCartData();
  const orderLines = lines.map((l) => `- ${l.name} x${l.qty} = ${rupiah(l.subtotal)}`).join("\n");

  return [
    "Halo, saya ingin memesan RERE FOOD.",
    "",
    `Nama: ${data.nama}`,
    `Nomor WhatsApp: ${data.wa}`,
    `Alamat: ${data.alamat}`,
    "",
    "Pesanan:",
    orderLines,
    "",
    `Total Pesanan: ${rupiah(totalPrice)}`,
    "",
    `Catatan: ${data.catatan || "-"}`,
    "",
    "Terima kasih.",
  ].join("\n");
}

$("#checkout-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  const data = {
    nama: form.nama.value.trim(),
    wa: form.wa.value.trim(),
    alamat: form.alamat.value.trim(),
    catatan: form.catatan.value.trim(),
  };

  if (getCartData().totalQty === 0) { showToast("Keranjang masih kosong"); return; }
  if (!validateForm(data)) return;

  const link = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(buildWhatsAppMessage(data))}`;
  window.open(link, "_blank", "noopener");
  showToast("WhatsApp dibuka. Kirim pesanmu ke admin untuk konfirmasi.");
});

/* ---------- 5. Event klik ---------- */

// Pilih isi (contoh: Sosis Solo isi 3 / isi 5): perbarui harga dan tombol tambah
function selectOption(btn) {
  const [id, idx] = btn.dataset.opt.split("|");
  const card = btn.closest(".card");
  card.querySelectorAll(".opt").forEach((b) => {
    b.classList.toggle("is-selected", b === btn);
    b.setAttribute("aria-pressed", String(b === btn));
  });
  const o = findProduct(id).options[Number(idx)];
  card.querySelector(".price-value").textContent = rupiah(o.price);
  card.querySelector(".price-unit").textContent = "/ " + o.unit;
  card.querySelector("[data-add]").dataset.add = btn.dataset.opt;
}

document.addEventListener("click", (e) => {
  const add = e.target.closest("[data-add]");
  const inc = e.target.closest("[data-inc]");
  const dec = e.target.closest("[data-dec]");
  const del = e.target.closest("[data-del]");
  const opt = e.target.closest("[data-opt]");
  if (opt) selectOption(opt);
  if (add) addToCart(add.dataset.add);
  if (inc) changeQty(inc.dataset.inc, 1);
  if (dec) changeQty(dec.dataset.dec, -1);
  if (del) removeFromCart(del.dataset.del);
});

$("#open-cart").addEventListener("click", openCart);
$("#close-cart").addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);
$("#checkout-btn").addEventListener("click", openCheckout);
$("#close-checkout").addEventListener("click", closeCheckout);
modal.addEventListener("click", (e) => { if (e.target === modal) closeCheckout(); });

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeCart(); closeCheckout(); setMenu(false); }
});

/* ---------- 6. Link WhatsApp & media sosial ---------- */
document.querySelectorAll("[data-wa]").forEach((el) => {
  el.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent("Halo RERE FOOD, saya ingin bertanya.")}`;
});
$("#footer-wa").textContent = WA_DISPLAY;

document.querySelectorAll("[data-social]").forEach((el) => { el.href = SOCIALS[el.dataset.social].url; });
document.querySelectorAll("[data-username]").forEach((el) => { el.textContent = SOCIALS[el.dataset.username].username; });

/* ---------- 7. Hamburger menu ---------- */
const hamburger = $("#hamburger");
const navMenu = $("#nav-menu");

function setMenu(open) {
  navMenu.classList.toggle("is-open", open);
  hamburger.classList.toggle("is-open", open);
  hamburger.setAttribute("aria-expanded", String(open));
  hamburger.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
}
hamburger.addEventListener("click", () => setMenu(!navMenu.classList.contains("is-open")));
navMenu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));

/* ---------- 8. Navbar saat digulir ---------- */
const navbar = $("#navbar");
function onScroll() { navbar.classList.toggle("is-scrolled", window.scrollY > 10); }
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- 9. Menu aktif sesuai bagian halaman ---------- */
const navLinks = document.querySelectorAll(".nav__link");
if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navLinks.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${entry.target.id}`));
      }
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  navLinks.forEach((l) => { const s = document.querySelector(l.getAttribute("href")); if (s) sectionObserver.observe(s); });
}

/* ---------- 10. Animasi muncul saat digulir ---------- */
function setupReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("is-visible")); return; }
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); obs.unobserve(entry.target); }
    });
  }, { threshold: 0.15 });
  els.forEach((el) => observer.observe(el));
}

/* ---------- 11. Placeholder foto & logo ---------- */
document.querySelectorAll(".hero .img-box img, .about .img-box img").forEach(watchImage);
const logoImg = document.querySelector(".logo__img");
const hideLogo = () => { logoImg.hidden = true; };
logoImg.addEventListener("error", hideLogo);
if (logoImg.complete && logoImg.naturalWidth === 0) hideLogo();

/* ---------- Mulai ---------- */
renderProducts();
renderCart();
setupReveal();
