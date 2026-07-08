/* =========================================================
   La Croisette Abidjan — interactions
   ========================================================= */
(function () {
  "use strict";

  const MENU = window.MENU || [];
  const WHATSAPP = window.WHATSAPP || "";
  const fmt = (n) => n.toLocaleString("fr-FR").replace(/ /g, " ") + " F";

  /* ---------- Panier ---------- */
  const cart = new Map(); // name -> {name, price, qty}

  /* ---------- Rendu du menu ---------- */
  const tabsEl = document.getElementById("menuTabs");
  const panelsEl = document.getElementById("menuPanels");

  MENU.forEach((cat, i) => {
    const tab = document.createElement("button");
    tab.className = "menu__tab" + (i === 0 ? " active" : "");
    tab.textContent = cat.title;
    tab.dataset.target = cat.id;
    tabsEl.appendChild(tab);

    const panel = document.createElement("div");
    panel.className = "menu__panel" + (i === 0 ? " active" : "");
    panel.id = "panel-" + cat.id;

    let html = cat.note ? `<p class="menu__panel-note">« ${cat.note} »</p>` : "";
    cat.items.forEach((item) => {
      html += `
        <div class="dish">
          <div class="dish__main">
            <span class="dish__name">${item.name}</span>
          </div>
          <span class="dish__dots"></span>
          <span class="dish__price">${fmt(item.price)}</span>
          <button class="dish__add" data-name="${encodeURIComponent(item.name)}" data-price="${item.price}" aria-label="Ajouter ${item.name}">+</button>
        </div>`;
    });
    panel.innerHTML = html;
    panelsEl.appendChild(panel);
  });

  /* ---------- Onglets ---------- */
  tabsEl.addEventListener("click", (e) => {
    const tab = e.target.closest(".menu__tab");
    if (!tab) return;
    tabsEl.querySelectorAll(".menu__tab").forEach((t) => t.classList.remove("active"));
    panelsEl.querySelectorAll(".menu__panel").forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById("panel-" + tab.dataset.target).classList.add("active");
  });

  /* ---------- Ajout au panier ---------- */
  panelsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".dish__add");
    if (!btn) return;
    const name = decodeURIComponent(btn.dataset.name);
    const price = parseInt(btn.dataset.price, 10);
    addItem(name, price);
    toast(`« ${name} » ajouté`);
  });

  function addItem(name, price) {
    if (cart.has(name)) cart.get(name).qty++;
    else cart.set(name, { name, price, qty: 1 });
    renderCart();
  }
  function changeQty(name, delta) {
    if (!cart.has(name)) return;
    const it = cart.get(name);
    it.qty += delta;
    if (it.qty <= 0) cart.delete(name);
    renderCart();
  }

  /* ---------- Rendu du panier ---------- */
  const drawer = document.getElementById("drawer");
  const itemsEl = document.getElementById("drawerItems");
  const emptyEl = document.getElementById("drawerEmpty");
  const footEl = document.getElementById("drawerFoot");
  const totalEl = document.getElementById("drawerTotal");
  const countEl = document.getElementById("cartCount");

  function cartTotal() {
    let t = 0;
    cart.forEach((it) => (t += it.price * it.qty));
    return t;
  }
  function cartCount() {
    let c = 0;
    cart.forEach((it) => (c += it.qty));
    return c;
  }

  function renderCart() {
    countEl.textContent = cartCount();
    totalEl.textContent = fmt(cartTotal());

    if (cart.size === 0) {
      itemsEl.innerHTML = "";
      emptyEl.style.display = "flex";
      footEl.style.display = "none";
      return;
    }
    emptyEl.style.display = "none";
    footEl.style.display = "block";

    let html = "";
    cart.forEach((it) => {
      html += `
        <div class="drawer__item">
          <div class="drawer__item-main">
            <div class="drawer__item-name">${it.name}</div>
            <div class="drawer__item-price">${fmt(it.price)} × ${it.qty} = ${fmt(it.price * it.qty)}</div>
          </div>
          <div class="drawer__qty">
            <button data-act="dec" data-name="${encodeURIComponent(it.name)}" aria-label="Retirer">−</button>
            <span>${it.qty}</span>
            <button data-act="inc" data-name="${encodeURIComponent(it.name)}" aria-label="Ajouter">+</button>
          </div>
        </div>`;
    });
    itemsEl.innerHTML = html;
  }

  itemsEl.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const name = decodeURIComponent(b.dataset.name);
    changeQty(name, b.dataset.act === "inc" ? 1 : -1);
  });

  /* ---------- Drawer open/close ---------- */
  const openDrawer = () => drawer.classList.add("open");
  const closeDrawer = () => drawer.classList.remove("open");
  document.getElementById("cartToggle").addEventListener("click", openDrawer);
  document.getElementById("drawerClose").addEventListener("click", closeDrawer);
  document.getElementById("drawerBackdrop").addEventListener("click", closeDrawer);

  /* ---------- Envoi de la commande WhatsApp ---------- */
  document.getElementById("orderSend").addEventListener("click", () => {
    if (cart.size === 0) { toast("Votre panier est vide"); return; }
    const name = (document.getElementById("o-name").value || "").trim();
    const phone = (document.getElementById("o-phone").value || "").trim();
    const type = document.getElementById("o-type").value;
    const notes = (document.getElementById("o-notes").value || "").trim();

    let msg = "🍽️ *NOUVELLE COMMANDE — LA CROISETTE*%0A%0A";
    if (name) msg += `👤 Client : ${enc(name)}%0A`;
    if (phone) msg += `📞 Téléphone : ${enc(phone)}%0A`;
    msg += `📦 Service : ${enc(type)}%0A%0A`;
    msg += "*Détail de la commande :*%0A";
    cart.forEach((it) => {
      msg += `• ${it.qty} × ${enc(it.name)} — ${enc(fmt(it.price * it.qty))}%0A`;
    });
    msg += `%0A💰 *Total : ${enc(fmt(cartTotal()))}*%0A`;
    if (notes) msg += `%0A📝 Note : ${enc(notes)}%0A`;
    msg += "%0AMerci de me confirmer la disponibilité. 🙏";

    window.open(`https://wa.me/${WHATSAPP}?text=${msg}`, "_blank");
  });

  /* ---------- Réservation WhatsApp ---------- */
  document.getElementById("bookingForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim();
    const date = f.date.value;
    const time = f.time.value;
    const guests = f.guests.value;
    const notes = f.notes.value.trim();

    const dateStr = date ? new Date(date + "T00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : date;

    let msg = "🥂 *DEMANDE DE RÉSERVATION — LA CROISETTE*%0A%0A";
    msg += `👤 Nom : ${enc(name)}%0A`;
    msg += `📅 Date : ${enc(dateStr)}%0A`;
    msg += `🕗 Heure : ${enc(time)}%0A`;
    msg += `👥 Couverts : ${enc(guests)}%0A`;
    if (notes) msg += `📝 Demande : ${enc(notes)}%0A`;
    msg += "%0AMerci de me confirmer la disponibilité. 🙏";

    window.open(`https://wa.me/${WHATSAPP}?text=${msg}`, "_blank");
  });

  function enc(s) { return encodeURIComponent(s).replace(/%20/g, " "); }

  /* ---------- Toast ---------- */
  const toastEl = document.getElementById("toast");
  let toastTimer;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  /* ---------- Nav scroll state + burger ---------- */
  const nav = document.getElementById("nav");
  window.addEventListener("scroll", () => {
    nav.classList.toggle("scrolled", window.scrollY > 60);
  });
  const burger = document.getElementById("burger");
  const links = document.getElementById("navLinks");
  const navOverlay = document.getElementById("navOverlay");
  const navClose = document.getElementById("navClose");
  const openNav = () => { links.classList.add("open"); navOverlay.classList.add("open"); };
  const closeNav = () => { links.classList.remove("open"); navOverlay.classList.remove("open"); };
  burger.addEventListener("click", openNav);
  navClose.addEventListener("click", closeNav);
  navOverlay.addEventListener("click", closeNav);
  links.addEventListener("click", (e) => { if (e.target.tagName === "A") closeNav(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeNav(); closeDrawer(); }
  });

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }),
    { threshold: 0.12 }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ---------- Vidéos : play/pause selon visibilité ---------- */
  const vio = new IntersectionObserver(
    (entries) => entries.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting) { v.play().catch(() => {}); }
      else { v.pause(); }
    }),
    { threshold: 0.25 }
  );
  document.querySelectorAll(".feature__media video").forEach((v) => vio.observe(v));

  /* ---------- Divers ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();
  // date min = aujourd'hui
  const bd = document.getElementById("b-date");
  if (bd) bd.min = new Date().toISOString().split("T")[0];

  renderCart();
})();
