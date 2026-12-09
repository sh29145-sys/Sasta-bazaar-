let shopWhatsAppNumber = "919876543210";

const firebaseConfig = {
  apiKey: "AIzaSyC_zJiPJDeuWhPlJWJ6EZi9Xmew-VqchQ0",
  authDomain: "sasta-bazaar-b586a.firebaseapp.com",
  projectId: "sasta-bazaar-b586a",
  storageBucket: "sasta-bazaar-b586a.firebasestorage.app",
  messagingSenderId: "1067301622766",
  appId: "1:1067301622766:web:fe99f3199c233bf18a74ff",
  measurementId: "G-CWL6RMZ37E"
};

let db = null;
try {
  if (typeof firebase !== "undefined") { firebase.initializeApp(firebaseConfig); db = firebase.firestore(); }
} catch (e) {}

let cart = JSON.parse(localStorage.getItem("sb_cart") || "[]");
let wishlist = JSON.parse(localStorage.getItem("sb_wishlist") || "[]");
let recentlyViewed = JSON.parse(localStorage.getItem("sb_recent") || "[]");
let searchHistory = JSON.parse(localStorage.getItem("sb_searches") || '["Smart Watch","Headphones","Shoes"]');
let sastaCoins = Number(localStorage.getItem("sb_coins") || 50);
let compareList = [], currentCategory = "all", currentMaxBudget = 0, appliedDiscount = 0, selectedVariant = "Standard", currentLang = "en";
let activeModalProduct = { title: "", price: 0, oldPrice: 0, desc: "" };
const $ = id => document.getElementById(id);

(function init() {
  const loc = localStorage.getItem("sasta_bazaar_loc");
  if (loc) { $("user-location").innerText = loc; if ($("menu-saved-loc")) $("menu-saved-loc").innerText = "Deliver to: " + loc; updateETA(); }
  if (localStorage.getItem("sb_dark") === "1") { document.body.classList.add("dark-mode"); $("theme-btn").innerHTML = "&#9728;&#65039;"; }
  const c = JSON.parse(localStorage.getItem("sb_customer") || "null");
  if (c) { $("cust-name").value = c.name || ""; $("cust-phone").value = c.phone || ""; $("cust-address").value = c.address || ""; }
  updateCoinsUI(); updateWishlistBadge(); updateBadge(); renderRecentlyViewed(); loadLiveProducts(); loadDynamicBanner();
  let sec = 9930;
  setInterval(() => {
    sec = sec > 0 ? sec - 1 : 9930;
    const h = String(Math.floor(sec / 3600)).padStart(2, "0"), m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0"), s = String(sec % 60).padStart(2, "0");
    if ($("flash-timer")) $("flash-timer").innerText = `${h}h : ${m}m : ${s}s`;
  }, 1000);
  let idx = 0;
  setInterval(() => {
    const sl = $("banner-slider");
    if (sl && sl.style.display !== "none") { idx = (idx + 1) % 3; sl.scrollTo({ left: idx * (sl.clientWidth * 0.88), behavior: "smooth" }); }
  }, 4000);
})();

function switchView(name) {
  document.querySelectorAll(".app-view").forEach(v => v.classList.remove("active-view"));
  if ($("view-" + name)) $("view-" + name).classList.add("active-view");
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  if ($("nav-" + name)) $("nav-" + name).classList.add("active");
  $("search-suggestions").style.display = "none";
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (name === "cart") { $("cart-body").style.display = "block"; $("order-success").style.display = "none"; renderCart(); }
  if (name === "deals") {
    const box = $("deals-list-container"); box.innerHTML = "";
    document.querySelectorAll("#products-container .product-card").forEach(c => { const cl = c.cloneNode(true); cl.style.display = "flex"; box.appendChild(cl); });
  }
}

function toggleDarkMode() {
  const dark = document.body.classList.toggle("dark-mode");
  localStorage.setItem("sb_dark", dark ? "1" : "0");
  $("theme-btn").innerHTML = dark ? "&#9728;&#65039;" : "&#127769;";
  showToast(dark ? "🌙 Dark Mode On" : "☀️ Light Mode On");
}

function toggleLanguage() {
  currentLang = currentLang === "en" ? "hi" : "en";
  $("lang-btn").innerText = currentLang === "en" ? "HI" : "EN";
  document.querySelectorAll("[data-en]").forEach(el => el.innerText = el.getAttribute("data-" + currentLang));
  $("search-input").placeholder = currentLang === "hi" ? "घड़ी, जूते, मोबाइल खोजें..." : "Search watches, shoes, mobiles...";
  showToast(currentLang === "hi" ? "🌐 भाषा: हिंदी" : "🌐 Language: English");
}

function changeLocation() {
  const val = prompt("Apna Gaon / Shahar aur Pincode likhein:", localStorage.getItem("sasta_bazaar_loc") || "");
  if (val && val.trim()) {
    localStorage.setItem("sasta_bazaar_loc", val.trim()); $("user-location").innerText = val.trim();
    if ($("menu-saved-loc")) $("menu-saved-loc").innerText = "Deliver to: " + val.trim();
    updateETA(); showToast("📍 Location saved!");
  }
}
function updateETA() { const d = new Date(); d.setDate(d.getDate() + 3); if ($("delivery-eta")) $("delivery-eta").innerText = "By " + d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }); }

function toggleBanners(show) {
  [".icon-cat-strip", "#banner-slider", "#quick-strip-box", ".budget-strip"].forEach(s => { const e = document.querySelector(s); if (e) e.style.display = show ? (s === "#quick-strip-box" ? "block" : "flex") : "none"; });
}
function showSearchHistory() {
  const drop = $("search-suggestions"); if ($("search-input").value.trim() || !searchHistory.length) return;
  drop.innerHTML = "<div style='padding:6px 12px;font-size:11px;color:#6b7280;font-weight:700;'>RECENT SEARCHES</div>" + searchHistory.slice(0, 4).map(t => `<div class="search-sug-item" onclick="applySearchTerm('${t.replace(/'/g, "\\'")}')"><span>&#128337; ${t}</span><span>&#8598;</span></div>`).join("");
  drop.style.display = "block";
}
function applySearchTerm(t) { $("search-input").value = t; $("search-suggestions").style.display = "none"; handleSearch(); }
function handleSearch() {
  const q = $("search-input").value.trim(); $("clear-search").style.display = q ? "block" : "none"; $("search-suggestions").style.display = "none";
  if (!$("view-home").classList.contains("active-view") && q) switchView("home");
  if (q) {
    toggleBanners(false); currentCategory = "all"; $("products-heading").innerText = 'Results for "' + q + '"';
    if (q.length >= 3 && !searchHistory.includes(q)) { searchHistory = [q, ...searchHistory].slice(0, 5); localStorage.setItem("sb_searches", JSON.stringify(searchHistory)); }
  } else { toggleBanners(true); document.querySelectorAll(".icon-cat").forEach((c, i) => c.classList.toggle("active", i === 0)); $("products-heading").innerText = "Recommended For You"; }
  filterProducts();
}
function clearSearch() { $("search-input").value = ""; handleSearch(); }
function startVoiceSearch() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return alert("Voice Search support nahi hai.");
  const r = new SR(); r.lang = "en-IN"; showToast("🎤 Boliye..."); r.onresult = e => { $("search-input").value = e.results[0][0].transcript; handleSearch(); }; r.start();
}
function selectCategory(cat, el) {
  currentCategory = cat; document.querySelectorAll(".icon-cat").forEach(c => c.classList.remove("active")); if (el) el.classList.add("active");
  $("products-heading").innerText = { all: "Recommended For You", mobiles: "Mobiles", fashion: "Fashion & Shoes", electronics: "Electronics", home: "Home & Kitchen", daily: "Daily Needs" }[cat] || "Products";
  filterProducts();
}
function jumpToCategory(cat) { switchView("home"); selectCategory(cat, document.querySelectorAll(".icon-cat")[{ all: 0, mobiles: 1, fashion: 2, electronics: 3, home: 4, daily: 5 }[cat] || 0]); }
function filterByBudget(max, btn) { currentMaxBudget = max; document.querySelectorAll(".budget-chip").forEach(b => b.classList.remove("active")); if (btn) btn.classList.add("active"); filterProducts(); }
function sortProducts() {
  const m = $("sort-select").value, box = $("products-container");
  Array.from(box.querySelectorAll(".product-card")).sort((a, b) => m === "low" ? a.dataset.price - b.dataset.price : m === "high" ? b.dataset.price - a.dataset.price : m === "discount" ? b.dataset.discount - a.dataset.discount : 0).forEach(c => box.appendChild(c));
}
function filterProducts() {
  const q = $("search-input").value.trim().toLowerCase(); let n = 0;
  document.querySelectorAll("#products-container .product-card").forEach(c => {
    const ok = (c.querySelector("h4").innerText.toLowerCase().includes(q) || c.querySelector(".card-sub").innerText.toLowerCase().includes(q)) && (currentCategory === "all" || (c.dataset.category || "").toLowerCase() === currentCategory) && (!currentMaxBudget || +c.dataset.price <= currentMaxBudget);
    c.style.display = ok ? "flex" : "none"; if (ok) n++;
  });
  if ($("product-count-label")) $("product-count-label").innerText = n + " Items";
}
// === PART 1 END ===
function loadLiveProducts() {
  if (!db) return;
  db.collection("products").orderBy("createdAt", "desc").onSnapshot(snap => {
    const box = $("products-container"); box.querySelectorAll(".dynamic-product").forEach(e => e.remove());
    snap.forEach(doc => {
      const p = doc.data(), price = +p.price || 0, old = +p.oldPrice || price + 300, disc = old > price ? Math.round(((old - price) / old) * 100) : 20;
      const sName = String(p.name || "Item").replace(/'/g, "\\'"), desc = p.description || p.category || "Best Quality", out = p.inStock === false;
      box.insertAdjacentHTML("afterbegin", `<div class="product-card dynamic-product" data-price="${price}" data-discount="${disc}" data-category="${(p.category || 'electronics').toLowerCase()}" data-desc="${desc.replace(/"/g, '&quot;')}"><span class="discount-tag">${disc}% OFF</span><button class="wish-heart-btn" onclick="toggleWishlist('${sName}',${price},this)">${wishlist.some(w => w.name === p.name) ? '&#10084;&#65039;' : '&#129293;'}</button>${out ? '<span class="out-of-stock-badge">Out of Stock</span>' : ''}<div class="img-box" onclick="openProductDetail(this)"><img alt="${p.name}" src="${p.image}"></div><div class="card-body"><div class="rating-pill">&#11088; 4.6 <span>(98)</span></div><h4 onclick="openProductDetail(this)">${p.name}</h4><p class="card-sub">${desc.slice(0, 28)}</p><div class="price-line"><span class="price-now">&#8377;${price}</span><span class="price-old">&#8377;${old}</span></div><div class="free-del-tag">${price >= 499 ? '&#10003; Free Delivery' : '+ &#8377;40 Delivery'}</div><div class="card-btn-row"><button class="add-btn" ${out ? 'disabled' : `onclick="addToCart('${sName}',${price})"`}>${out ? 'Out of Stock' : 'Add to Cart'}</button><button class="cmp-mini-btn" onclick="toggleCompare('${sName}',${price},${old},'${desc.slice(0, 25).replace(/'/g, '')}')">&#9878;&#65039;</button></div></div></div>`);
    });
    filterProducts();
  });
}
function loadDynamicBanner() {
  if (db) db.collection("settings").doc("banner").onSnapshot(d => { if (d.exists && d.data().title) { const s = document.querySelector(".slide-orange"); if (s) { s.querySelector("h2").innerText = d.data().title; if (d.data().subtitle) s.querySelector("p").innerHTML = d.data().subtitle; } } });
}

function toggleWishlist(name, price, btn) {
  const i = wishlist.findIndex(w => w.name === name);
  if (i >= 0) { wishlist.splice(i, 1); if (btn) btn.innerHTML = "&#129293;"; showToast("Removed from Wishlist"); }
  else { wishlist.push({ name, price }); if (btn) btn.innerHTML = "&#10084;&#65039;"; showToast("❤️ Saved to Wishlist!"); }
  localStorage.setItem("sb_wishlist", JSON.stringify(wishlist)); updateWishlistBadge();
}
function updateWishlistBadge() { if ($("wish-count")) $("wish-count").innerText = wishlist.length; }
function openWishlistModal() {
  showInfoModal("❤️ My Wishlist", wishlist.length ? wishlist.map((w, i) => `<div class="cart-item"><div><b>${w.name}</b><br><span style="color:#16a34a;">&#8377;${w.price}</span></div><div><button class="add-btn" style="padding:6px 10px;" onclick="addToCart('${w.name.replace(/'/g, "\\'")}',${w.price});closeInfoModal();">Cart</button> <button class="qty-btn" onclick="wishlist.splice(${i},1);localStorage.setItem('sb_wishlist',JSON.stringify(wishlist));updateWishlistBadge();openWishlistModal();">&#10006;</button></div></div>`).join("") : "<p style='text-align:center;padding:16px;'>Wishlist khali hai!</p>");
}
function toggleCompare(name, price, oldPrice, specs) {
  const i = compareList.findIndex(c => c.name === name);
  if (i >= 0) compareList.splice(i, 1); else { if (compareList.length >= 2) compareList.shift(); compareList.push({ name, price, oldPrice, specs }); }
  $("compare-count").innerText = compareList.length; showToast("⚖️ Compare (" + compareList.length + "/2)");
}
function openCompareModal() {
  if (compareList.length < 2) return showInfoModal("⚖️ Compare", "<p style='text-align:center;padding:14px;'>Kisi bhi 2 products par &#9878;&#65039; dabayein!</p>");
  const [a, b] = compareList;
  showInfoModal("⚖️ Comparison", `<table style="width:100%;font-size:13px;"><tr style="background:#f3f4f6;"><th>Info</th><th>${a.name}</th><th>${b.name}</th></tr><tr><td><b>Price</b></td><td style="color:#16a34a;"><b>&#8377;${a.price}</b></td><td style="color:#16a34a;"><b>&#8377;${b.price}</b></td></tr><tr><td><b>Specs</b></td><td>${a.specs}</td><td>${b.specs}</td></tr></table>`);
}
function renderRecentlyViewed() {
  if (!recentlyViewed.length || !$("recently-viewed-box")) return;
  $("recently-viewed-box").style.display = "block";
  $("recently-viewed-list").innerHTML = recentlyViewed.map(r => `<div class="mini-deal-card" onclick="openQuickProduct('${r.title.replace(/'/g, "\\'")}',${r.price},${r.oldPrice},'${r.desc.replace(/'/g, "\\'")}')"><div class="mini-img">&#128717;</div><p>${r.title}</p><b>&#8377;${r.price}</b></div>`).join("");
}

function openProductDetail(el) {
  const c = el.closest(".product-card"), title = c.querySelector("h4").innerText, img = c.querySelector("img").src, desc = c.dataset.desc || c.querySelector(".card-sub").innerText;
  const price = +c.querySelector(".price-now").innerText.replace(/\D/g, ""), old = +c.querySelector(".price-old").innerText.replace(/\D/g, ""), out = c.querySelector(".add-btn").disabled;
  activeModalProduct = { title, price, oldPrice: old, desc };
  recentlyViewed = [{ title, price, oldPrice: old, desc }, ...recentlyViewed.filter(r => r.title !== title)].slice(0, 5);
  localStorage.setItem("sb_recent", JSON.stringify(recentlyViewed)); renderRecentlyViewed();
  $("pm-title").innerText = title; $("pm-img").src = img; $("pm-desc").innerText = desc; $("pm-price").innerText = "₹" + price; $("pm-mrp").innerText = "₹" + old; $("pm-pin-msg").innerText = "";
  selectedVariant = "Standard"; document.querySelectorAll(".var-btn").forEach((b, i) => b.classList.toggle("active", i === 0));
  const addB = $("pm-add-btn"), buyB = $("pm-buy-btn"); addB.disabled = out; buyB.style.display = out ? "none" : "block";
  addB.onclick = () => { addToCart(title + " (" + selectedVariant + ")", price); closeProductDetail(); };
  buyB.onclick = () => { addToCart(title + " (" + selectedVariant + ")", price); closeProductDetail(); switchView("cart"); };
  $("product-modal").style.display = "flex";
}
function openQuickProduct(title, price, old, desc) {
  activeModalProduct = { title, price, oldPrice: old, desc };
  $("pm-title").innerText = title; $("pm-img").src = "https://via.placeholder.com/200x200?text=" + encodeURIComponent(title); $("pm-desc").innerText = desc; $("pm-price").innerText = "₹" + price; $("pm-mrp").innerText = "₹" + old;
  $("pm-add-btn").disabled = false; $("pm-buy-btn").style.display = "block";
  $("pm-add-btn").onclick = () => { addToCart(title, price); closeProductDetail(); };
  $("pm-buy-btn").onclick = () => { addToCart(title, price); closeProductDetail(); switchView("cart"); };
  $("product-modal").style.display = "flex";
}
function closeProductDetail() { $("product-modal").style.display = "none"; }
function selectVariant(btn) { document.querySelectorAll(".var-btn").forEach(b => b.classList.remove("active")); btn.classList.add("active"); selectedVariant = btn.innerText; }
function checkPincodeCOD() { const p = $("pm-pincode").value.trim(); $("pm-pin-msg").innerHTML = (p.length === 6 && !isNaN(p)) ? `<span style='color:#16a34a;font-weight:bold;'>✅ Pincode ${p} par COD uplabdh hai!</span>` : "<span style='color:#dc2626;'>Sahi 6-digit Pincode dalein.</span>"; }
function shareProductWhatsApp() { window.open("https://wa.me/?text=" + encodeURIComponent(`Sasta Bazaar Deal: *${activeModalProduct.title}* sirf *Rs.${activeModalProduct.price}* mein! ${window.location.href}`), "_blank"); }
function inquireBulkOrder() { window.open("https://wa.me/" + shopWhatsAppNumber + "?text=" + encodeURIComponent(`Namaste! Mujhe *${activeModalProduct.title}* bulk mein chahiye.`), "_blank"); }

function updateCoinsUI() { localStorage.setItem("sb_coins", sastaCoins); if ($("header-coins")) $("header-coins").innerText = sastaCoins; if ($("avail-coins-lbl")) $("avail-coins-lbl").innerText = sastaCoins; if ($("coins-val-lbl")) $("coins-val-lbl").innerText = sastaCoins; }
function openWalletModal() { showInfoModal("🪙 Sasta Coins", `<div style="text-align:center;padding:12px;"><h2>${sastaCoins} Coins</h2><p style="margin:8px 0 12px;font-size:13px;">1 Coin = &#8377;1 Discount in Cart!</p><button class="primary-app-btn" onclick="claimDailyBonus()">+10 Daily Bonus Lein</button></div>`); }
function claimDailyBonus() { const t = new Date().toDateString(); if (localStorage.getItem("sb_checkin") === t) return showToast("Aaj ka bonus mil chuka hai!"); sastaCoins += 10; localStorage.setItem("sb_checkin", t); updateCoinsUI(); showToast("🎉 +10 Coins mile!"); }
function openSpinModal() { showInfoModal("🎰 Spin & Win", `<div style="text-align:center;padding:12px;"><div id="sp-ic" style="font-size:56px;transition:1s;">&#127921;</div><button class="primary-app-btn" style="margin-top:10px;" onclick="spinNow()">Spin Now</button><div id="sp-res" style="margin-top:10px;font-weight:bold;color:#16a34a;"></div></div>`); }
function spinNow() { if ($("sp-ic")) $("sp-ic").style.transform = "rotate(720deg)"; setTimeout(() => { sastaCoins += 20; updateCoinsUI(); if ($("sp-res")) $("sp-res").innerText = "🎉 20 Sasta Coins jeete!"; }, 700); }

function saveCart() { localStorage.setItem("sb_cart", JSON.stringify(cart)); updateBadge(); }
function updateBadge() { if ($("cart-count")) $("cart-count").innerText = cart.reduce((s, i) => s + i.qty, 0); }
function addToCart(name, price) { const it = cart.find(c => c.name === name); if (it) it.qty++; else cart.push({ name, price, qty: 1 }); saveCart(); showToast("✅ Added to Cart!"); }
function copyCoupon(c) { if (navigator.clipboard) navigator.clipboard.writeText(c); showToast("🎟️ Copied: " + c); }
function applyCoupon() {
  const code = $("coupon-input").value.trim().toUpperCase();
  if (code === "SASTA50" || code === "WELCOME50") { appliedDiscount = 50; showToast("🎉 ₹50 OFF Applied!"); renderCart(); return; }
  if (db) db.collection("coupons").where("code", "==", code).where("active", "==", true).get().then(s => { appliedDiscount = !s.empty ? (+s.docs[0].data().discount || 50) : 0; if (!appliedDiscount) alert("Invalid Coupon!"); renderCart(); });
}
function toggleUPIBox() { $("upi-info-box").style.display = document.querySelector('input[name="payMode"]:checked').value.includes("UPI") ? "block" : "none"; }

function renderCart() {
  const itemsDiv = $("cart-items"), giftChk = $("gift-wrap-chk"), coinsChk = $("use-coins-chk");
  if (!cart.length) {
    itemsDiv.innerHTML = `<div style="text-align:center;padding:24px;"><h3>Cart Khali Hai!</h3><button class="primary-app-btn" style="margin-top:12px;" onclick="switchView('home')">&#127968; Start Shopping</button></div>`;
    $("coupon-section").style.display = "none"; $("checkout-section").style.display = "none"; return;
  }
  itemsDiv.innerHTML = cart.map((c, i) => `<div class="cart-item"><div><b>${c.name}</b><br><span style="color:#16a34a;">&#8377;${c.price} x ${c.qty} = &#8377;${c.price * c.qty}</span></div><div class="qty-controls"><button class="qty-btn" onclick="changeQty(${i},-1)">-</button><b>${c.qty}</b><button class="qty-btn" onclick="changeQty(${i},1)">+</button></div></div>`).join("");
  if ($("gift-note-input")) $("gift-note-input").style.display = giftChk && giftChk.checked ? "block" : "none";
  const sub = cart.reduce((s, i) => s + i.price * i.qty, 0), del = sub >= 499 ? 0 : 40, gift = giftChk && giftChk.checked ? 20 : 0;
  const off = sub > appliedDiscount ? appliedDiscount : 0, coins = coinsChk && coinsChk.checked ? Math.min(sastaCoins, Math.max(0, sub - off)) : 0;
  const total = Math.max(0, sub + del + gift - off - coins);
  $("bill-breakdown").innerHTML = `<div>Items: <b>&#8377;${sub}</b></div><div>Delivery: <b>${del === 0 ? 'FREE' : '&#8377;' + del}</b></div>${gift ? '<div>Gift: <b>+&#8377;20</b></div>' : ''}${off ? `<div style="color:#16a34a;">Coupon: <b>-&#8377;${off}</b></div>` : ''}${coins ? `<div style="color:#d97706;">Coins: <b>-&#8377;${coins}</b></div>` : ''}`;
  $("modal-total").innerText = "Grand Total: ₹" + total; $("coupon-section").style.display = "block"; $("checkout-section").style.display = "block";
}
function changeQty(i, d) { cart[i].qty += d; if (cart[i].qty <= 0) cart.splice(i, 1); saveCart(); renderCart(); }
function getLiveGPSLocation() { if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => { $("cust-address").value += ` GPS: https://maps.google.com/?q=${p.coords.latitude},${p.coords.longitude}`; showToast("📍 GPS Added!"); }); }

function placeOrder() {
  const name = $("cust-name").value.trim(), phone = $("cust-phone").value.trim(), address = $("cust-address").value.trim();
  if (!name || !phone || !address) return alert("Naam, Phone aur Address bharein!");
  localStorage.setItem("sb_customer", JSON.stringify({ name, phone, address }));
  const payMode = document.querySelector('input[name="payMode"]:checked').value;
  const sub = cart.reduce((s, i) => s + i.price * i.qty, 0), del = sub >= 499 ? 0 : 40, gift = $("gift-wrap-chk").checked ? 20 : 0;
  const off = sub > appliedDiscount ? appliedDiscount : 0, coins = $("use-coins-chk").checked ? Math.min(sastaCoins, Math.max(0, sub - off)) : 0;
  const finalTotal = Math.max(0, sub + del + gift - off - coins), orderId = "#SB" + Math.floor(1000 + Math.random() * 9000);
  if (coins) sastaCoins -= coins; sastaCoins += Math.floor(finalTotal / 20); updateCoinsUI();
  const msg = `*New Order - Sasta Bazaar*\nID: ${orderId}\nName: ${name}\nPhone: ${phone}\nAddress: ${address}\nPay: ${payMode}\n\n` + cart.map((c, i) => `${i + 1}. ${c.name} (x${c.qty}) - Rs.${c.price * c.qty}`).join("\n") + `\n\n*Total: Rs.${finalTotal}*`;
  if (db) db.collection("orders").add({ orderId, customerName: name, phone, address, paymentMode: payMode, items: cart, totalAmount: finalTotal, status: "New Order", orderTime: new Date().toLocaleString() });
  $("cart-body").style.display = "none"; $("order-success").style.display = "block";
  $("order-success").innerHTML = `<div style="font-size:44px;">&#127881;</div><h2 style="color:#16a34a;">Order Confirmed!</h2><p style="margin:8px 0 14px;">ID: <b>${orderId}</b> &bull; Total: <b>&#8377;${finalTotal}</b></p><a href="https://wa.me/${shopWhatsAppNumber}?text=${encodeURIComponent(msg)}" target="_blank" class="whatsapp-order-btn" style="margin-bottom:8px;">&#128172; Send on WhatsApp</a><button class="primary-app-btn" onclick="switchView('home')">&#127968; Back to Home</button>`;
  cart = []; appliedDiscount = 0; saveCart();
}

function trackOrder() {
  const q = $("track-input").value.trim().toLowerCase(), res = $("track-result");
  if (!q) return res.innerHTML = "<p style='color:#dc2626;'>Order ID ya Phone dalein.</p>";
  if (!db) return; res.innerHTML = "Checking...";
  db.collection("orders").get().then(snap => {
    let html = "";
    snap.forEach(doc => { const o = doc.data(); if ((o.orderId || "").toLowerCase().includes(q) || (o.phone || "").toLowerCase().includes(q)) html += `<div style="border:1px solid #cbd5e1;padding:10px;border-radius:8px;margin-bottom:8px;"><b>${o.orderId}</b> - <span style="color:#16a34a;font-weight:bold;">${o.status || "New Order"}</span><br>Name: ${o.customerName} | Bill: <b>&#8377;${o.totalAmount}</b></div>`; });
    res.innerHTML = html || "<p style='color:#dc2626;'>Koi order nahi mila.</p>";
  });
}

function requestCallback() { const n = prompt("Apna Mobile Number likhein:"); if (n) window.open("https://wa.me/" + shopWhatsAppNumber + "?text=" + encodeURIComponent("Call Back: " + n), "_blank"); }
function referAndEarn() { window.open("https://wa.me/?text=" + encodeURIComponent("Sasta Bazaar App se shopping karein aur ₹50 Bonus paayein! " + window.location.href), "_blank"); }
function openFAQModal() { showInfoModal("💬 FAQ", "<p><b>1. Delivery:</b> 2-4 din mein.<br><b>2. Payment:</b> COD & UPI.<br><b>3. Return:</b> 7-Day Easy Replacement.</p>"); }
function openPolicyModal() { showInfoModal("📜 Policies", "<p><b>7-Day Return</b>, <b>Open-Box Check</b>, aur <b>100% Privacy Protection</b> uplabdh hai.</p>"); }
function contactSupport() { window.open("https://wa.me/" + shopWhatsAppNumber + "?text=" + encodeURIComponent("Namaste Sasta Bazaar!"), "_blank"); }
function showInfoModal(t, b) { $("info-modal-title").innerText = t; $("info-modal-body").innerHTML = b; $("info-modal").style.display = "flex"; }
function closeInfoModal() { $("info-modal").style.display = "none"; }
function showToast(txt) { const t = $("toast"); if (!t) return; t.innerText = txt; t.className = "show"; setTimeout(() => t.className = "", 2000); }
// === PART 2 END ===
