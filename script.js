let shopWhatsAppNumber = "919876543210";

// Firebase Configuration (Sasta Bazaar)
const firebaseConfig = {
  apiKey: "AIzaSyC_zJiPJDeuWhPlJWJ6EZi9Xmew-VqchQ0",
  authDomain: "sasta-bazaar-b586a.firebaseapp.com",
  projectId: "sasta-bazaar-b586a",
  storageBucket: "sasta-bazaar-b586a.firebasestorage.app",
  messagingSenderId: "1067301622766",
  appId: "1:1067301622766:web:fe99f3199c233bf18a74ff",
  measurementId: "G-CWL6RMZ37E"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// App State (Local Storage)
let cart = JSON.parse(localStorage.getItem("sb_cart")) || [];
let wishlist = JSON.parse(localStorage.getItem("sb_wishlist")) || [];
let compareList = [];
let recentlyViewed = JSON.parse(localStorage.getItem("sb_recent")) || [];
let searchHistory = JSON.parse(localStorage.getItem("sb_searches")) || ["Smart Watch", "Headphones", "Running Shoes"];
let sastaCoins = Number(localStorage.getItem("sb_coins") || 50);

let currentCategory = "all";
let currentMaxBudget = 0;
let appliedDiscount = 0;
let appliedCouponCode = "";
let selectedVariant = "Standard";
let currentLang = "en";
let activeModalProduct = { title: "", price: 0, oldPrice: 0, desc: "", img: "" };

// Startup Initialization
initApp();

function initApp() {
  initLocation();
  initTheme();
  updateCoinsUI();
  updateWishlistBadge();
  updateBadge();
  autoFillSavedCustomer();
  loadLiveProducts();
  loadDynamicBanner();
  renderRecentlyViewed();
  startFlashTimer();
  startBannerAutoSlide();
}

// ================= 1. NAVIGATION & VIEW SWITCHER =================
function switchView(viewName) {
  document.querySelectorAll(".app-view").forEach(v => v.classList.remove("active-view"));
  const target = document.getElementById("view-" + viewName);
  if (target) target.classList.add("active-view");

  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  const navBtn = document.getElementById("nav-" + viewName);
  if (navBtn) navBtn.classList.add("active");

  document.getElementById("search-suggestions").style.display = "none";
  window.scrollTo({ top: 0, behavior: "smooth" });

  if (viewName === "cart") {
    document.getElementById("cart-body").style.display = "block";
    document.getElementById("order-success").style.display = "none";
    renderCart();
  } else if (viewName === "deals") {
    loadDealsView();
  }
}

// ================= 2. DARK MODE & HINDI/ENGLISH SWITCH =================
function initTheme() {
  if (localStorage.getItem("sb_dark") === "1") {
    document.body.classList.add("dark-mode");
    document.getElementById("theme-btn").innerHTML = "&#9728;&#65039;";
  }
}

function toggleDarkMode() {
  const isDark = document.body.classList.toggle("dark-mode");
  localStorage.setItem("sb_dark", isDark ? "1" : "0");
  document.getElementById("theme-btn").innerHTML = isDark ? "&#9728;&#65039;" : "&#127769;";
  showToast(isDark ? "🌙 Dark Mode On" : "☀️ Light Mode On");
}

function toggleLanguage() {
  currentLang = currentLang === "en" ? "hi" : "en";
  document.getElementById("lang-btn").innerText = currentLang === "en" ? "HI" : "EN";

  document.querySelectorAll("[data-en]").forEach(el => {
    el.innerText = currentLang === "hi" ? el.getAttribute("data-hi") : el.getAttribute("data-en");
  });

  document.getElementById("search-input").placeholder =
    currentLang === "hi" ? "घड़ी, जूते, मोबाइल खोजें..." : "Search watches, shoes, mobiles...";
  showToast(currentLang === "hi" ? "🌐 भाषा: हिंदी" : "🌐 Language: English");
}

// ================= 3. LOCATION & EXPECTED DELIVERY =================
function initLocation() {
  const savedLoc = localStorage.getItem("sasta_bazaar_loc");
  if (savedLoc) {
    document.getElementById("user-location").innerText = savedLoc;
    const menuLoc = document.getElementById("menu-saved-loc");
    if (menuLoc) menuLoc.innerText = "Deliver to: " + savedLoc;
    updateDeliveryETA();
  }
}

function changeLocation() {
  const current = localStorage.getItem("sasta_bazaar_loc") || "";
  const newLoc = prompt("Apna Gaon / Shahar aur Pincode likhein (jaise: Giridih - 815318):", current);
  if (newLoc && newLoc.trim() !== "") {
    const cleanLoc = newLoc.trim();
    localStorage.setItem("sasta_bazaar_loc", cleanLoc);
    document.getElementById("user-location").innerText = cleanLoc;
    const menuLoc = document.getElementById("menu-saved-loc");
    if (menuLoc) menuLoc.innerText = "Deliver to: " + cleanLoc;
    updateDeliveryETA();
    showToast("📍 Location saved: " + cleanLoc);
  }
}

function updateDeliveryETA() {
  const etaDate = new Date();
  etaDate.setDate(etaDate.getDate() + 3);
  const options = { weekday: "short", day: "numeric", month: "short" };
  const etaEl = document.getElementById("delivery-eta");
  if (etaEl) etaEl.innerText = "By " + etaDate.toLocaleDateString("en-IN", options);
}

// ================= 4. SEARCH, VOICE SEARCH & FILTERS =================
function toggleHomeBanners(show) {
  const catStrip = document.querySelector(".icon-cat-strip");
  const banner = document.getElementById("banner-slider");
  const quickStrip = document.getElementById("quick-strip-box");
  const budgetStrip = document.querySelector(".budget-strip");

  if (catStrip) catStrip.style.display = show ? "flex" : "none";
  if (banner) banner.style.display = show ? "flex" : "none";
  if (quickStrip) quickStrip.style.display = show ? "block" : "none";
  if (budgetStrip) budgetStrip.style.display = show ? "flex" : "none";
}

function showSearchHistory() {
  const drop = document.getElementById("search-suggestions");
  const q = document.getElementById("search-input").value.trim();
  if (q.length > 0 || searchHistory.length === 0) return;

  let html = "<div style='padding:6px 12px; font-size:11px; color:#6b7280; font-weight:700;'>RECENT SEARCHES</div>";
  searchHistory.slice(0, 4).forEach(term => {
    html += `<div class="search-sug-item" onclick="applySearchTerm('${term.replace(/'/g, "\\'")}')">
      <span>&#128337; ${term}</span><span style="color:#9ca3af;">&#8598;</span>
    </div>`;
  });
  drop.innerHTML = html;
  drop.style.display = "block";
}

function applySearchTerm(term) {
  document.getElementById("search-input").value = term;
  document.getElementById("search-suggestions").style.display = "none";
  handleSearch();
}

function handleSearch() {
  const inputEl = document.getElementById("search-input");
  const clearBtn = document.getElementById("clear-search");
  const drop = document.getElementById("search-suggestions");
  const query = inputEl.value.trim();

  clearBtn.style.display = query.length > 0 ? "block" : "none";
  drop.style.display = "none";

  const homeView = document.getElementById("view-home");
  if (!homeView.classList.contains("active-view") && query.length > 0) {
    switchView("home");
  }

  if (query.length > 0) {
    toggleHomeBanners(false);
    currentCategory = "all";
    document.getElementById("products-heading").innerText = 'Results for "' + query + '"';

    if (query.length >= 3 && !searchHistory.includes(query)) {
      searchHistory.unshift(query);
      searchHistory = searchHistory.slice(0, 6);
      localStorage.setItem("sb_searches", JSON.stringify(searchHistory));
    }
  } else {
    toggleHomeBanners(true);
    document.querySelectorAll(".icon-cat").forEach((c, idx) => c.classList.toggle("active", idx === 0));
    document.getElementById("products-heading").innerText = "Recommended For You";
  }

  filterProducts();
}

function clearSearch() {
  document.getElementById("search-input").value = "";
  document.getElementById("clear-search").style.display = "none";
  document.getElementById("search-suggestions").style.display = "none";
  currentCategory = "all";
  toggleHomeBanners(true);
  document.querySelectorAll(".icon-cat").forEach((c, idx) => c.classList.toggle("active", idx === 0));
  document.getElementById("products-heading").innerText = "Recommended For You";
  filterProducts();
}

function startVoiceSearch() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    alert("Aapke browser mein Voice Search support nahi hai. Type karke search karein.");
    return;
  }
  const rec = new SpeechRec();
  rec.lang = "en-IN";
  showToast("🎤 Boliye... (jaise: Smart Watch)");
  rec.onresult = function(e) {
    const spoken = e.results[0][0].transcript;
    document.getElementById("search-input").value = spoken;
    handleSearch();
  };
  rec.start();
}

function selectCategory(category, el) {
  currentCategory = category;
  document.querySelectorAll(".icon-cat").forEach(c => c.classList.remove("active"));
  if (el) el.classList.add("active");

  const titles = {
    all: "Recommended For You",
    mobiles: "Mobiles & Accessories",
    fashion: "Fashion, Shoes & Bags",
    electronics: "Electronics & Gadgets",
    home: "Home & Kitchen Essentials",
    daily: "Daily Needs & Groceries"
  };
  document.getElementById("products-heading").innerText = titles[category] || "Top Products";
  filterProducts();
}

function jumpToCategory(category) {
  switchView("home");
  const mapIndex = { all: 0, mobiles: 1, fashion: 2, electronics: 3, home: 4, daily: 5 };
  const idx = mapIndex[category] !== undefined ? mapIndex[category] : 0;
  selectCategory(category, document.querySelectorAll(".icon-cat")[idx]);
}

function filterByBudget(maxPrice, btn) {
  currentMaxBudget = maxPrice;
  document.querySelectorAll(".budget-chip").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  filterProducts();
}

function sortProducts() {
  const mode = document.getElementById("sort-select").value;
  const container = document.getElementById("products-container");
  const cards = Array.from(container.querySelectorAll(".product-card"));

  cards.sort((a, b) => {
    const pA = Number(a.getAttribute("data-price") || 0);
    const pB = Number(b.getAttribute("data-price") || 0);
    const dA = Number(a.getAttribute("data-discount") || 0);
    const dB = Number(b.getAttribute("data-discount") || 0);
    if (mode === "low") return pA - pB;
    if (mode === "high") return pB - pA;
    if (mode === "discount") return dB - dA;
    return 0;
  });

  cards.forEach(card => container.appendChild(card));
}

function filterProducts() {
  const input = document.getElementById("search-input").value.trim().toLowerCase();
  const cards = document.querySelectorAll("#products-container .product-card");
  let visibleCount = 0;

  cards.forEach(card => {
    const title = card.querySelector("h4").innerText.toLowerCase();
    const sub = card.querySelector(".card-sub").innerText.toLowerCase();
    const cat = (card.getAttribute("data-category") || "").toLowerCase();
    const price = Number(card.getAttribute("data-price") || 0);

    const matchesSearch = title.includes(input) || sub.includes(input);
    const matchesCategory = currentCategory === "all" || cat === currentCategory;
    const matchesBudget = currentMaxBudget === 0 || price <= currentMaxBudget;

    if (matchesSearch && matchesCategory && matchesBudget) {
      card.style.display = "flex";
      visibleCount++;
    } else {
      card.style.display = "none";
    }
  });

  const countLabel = document.getElementById("product-count-label");
  if (countLabel) countLabel.innerText = visibleCount + " Items";
}

// ================= 5. FIREBASE LIVE PRODUCTS & BANNER =================
function loadLiveProducts() {
  const container = document.getElementById("products-container");
  if (!container) return;

  db.collection("products").orderBy("createdAt", "desc").onSnapshot(snapshot => {
    container.querySelectorAll(".dynamic-product").forEach(el => el.remove());

    snapshot.forEach(doc => {
      const p = doc.data();
      const cat = (p.category || "electronics").toLowerCase();
      const oldPrice = Number(p.oldPrice) || (Number(p.price) + 300);
      const price = Number(p.price) || 0;
      const discount = oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 20;
      const safeName = String(p.name || "Product").replace(/'/g, "\\'");
      const desc = p.description || p.category || "Premium Quality Product";
      const outOfStock = p.inStock === false;
      const isWished = wishlist.some(w => w.name === p.name);

      const cardHTML = `
        <div class="product-card dynamic-product" data-price="${price}" data-discount="${discount}" data-category="${cat}" data-desc="${desc.replace(/"/g, '&quot;')}">
          <span class="discount-tag">${discount}% OFF</span>
          <button class="wish-heart-btn" onclick="toggleWishlist('${safeName}', ${price}, this)">${isWished ? '&#10084;&#65039;' : '&#129293;'}</button>
          ${outOfStock ? '<span class="out-of-stock-badge">Out of Stock</span>' : ''}
          <div class="img-box" onclick="openProductDetail(this)">
            <img alt="${p.name}" src="${p.image}">
          </div>
          <div class="card-body">
            <div class="rating-pill">&#11088; 4.6 <span>(98)</span></div>
            <h4 onclick="openProductDetail(this)">${p.name}</h4>
            <p class="card-sub">${desc.substring(0, 28)}${desc.length > 28 ? '...' : ''}</p>
            <div class="price-line">
              <span class="price-now">&#8377;${price}</span>
              <span class="price-old">&#8377;${oldPrice}</span>
            </div>
            <div class="free-del-tag">${price >= 499 ? '&#10003; Free Delivery &bull; COD' : '+ &#8377;40 Delivery'}</div>
            <div class="card-btn-row">
              <button class="add-btn" ${outOfStock ? 'disabled' : `onclick="addToCart('${safeName}', ${price})"`}>
                ${outOfStock ? 'Out of Stock' : 'Add to Cart'}
              </button>
              <button class="cmp-mini-btn" onclick="toggleCompare('${safeName}', ${price}, ${oldPrice}, '${desc.substring(0, 35).replace(/'/g, '')}')" title="Compare">&#9878;&#65039;</button>
            </div>
          </div>
        </div>
      `;
      container.insertAdjacentHTML("afterbegin", cardHTML);
    });

    filterProducts();
  });
}

function loadDynamicBanner() {
  db.collection("settings").doc("banner").onSnapshot(doc => {
    if (doc.exists) {
      const data = doc.data();
      const firstSlide = document.querySelector(".slide-orange");
      if (firstSlide && data.title) {
        firstSlide.querySelector("h2").innerText = data.title;
        if (data.subtitle) firstSlide.querySelector("p").innerHTML = data.subtitle;
      }
    }
  });
}

function loadDealsView() {
  const dealsBox = document.getElementById("deals-list-container");
  const homeCards = document.querySelectorAll("#products-container .product-card");
  if (!dealsBox) return;
  dealsBox.innerHTML = "";
  homeCards.forEach(card => {
    const clone = card.cloneNode(true);
    clone.style.display = "flex";
    dealsBox.appendChild(clone);
  });
}

// ================= 6. WISHLIST, COMPARE & RECENTLY VIEWED =================
function toggleWishlist(name, price, btn) {
  const idx = wishlist.findIndex(item => item.name === name);
  if (idx >= 0) {
    wishlist.splice(idx, 1);
    if (btn) btn.innerHTML = "&#129293;";
    showToast("Removed from Wishlist");
  } else {
    wishlist.push({ name: name, price: price });
    if (btn) btn.innerHTML = "&#10084;&#65039;";
    showToast("❤️ Saved to Wishlist!");
  }
  localStorage.setItem("sb_wishlist", JSON.stringify(wishlist));
  updateWishlistBadge();
}

function updateWishlistBadge() {
  const el = document.getElementById("wish-count");
  if (el) el.innerText = wishlist.length;
}

function openWishlistModal() {
  let html = "";
  if (wishlist.length === 0) {
    html = "<p style='text-align:center; color:#6b7280; padding:20px;'>Aapki Wishlist abhi khali hai. Pasand ke items par &#129293; dabayein!</p>";
  } else {
    wishlist.forEach((item, i) => {
      html += `
        <div class="cart-item">
          <div><b>${item.name}</b><br><span style="color:#16a34a;">&#8377;${item.price}</span></div>
          <div style="display:flex; gap:6px;">
            <button class="add-btn" style="padding:6px 10px;" onclick="addToCart('${item.name.replace(/'/g, "\\'")}', ${item.price}); closeInfoModal();">Move to Cart</button>
            <button class="qty-btn" onclick="wishlist.splice(${i},1); localStorage.setItem('sb_wishlist', JSON.stringify(wishlist)); updateWishlistBadge(); openWishlistModal();">&#10006;</button>
          </div>
        </div>
      `;
    });
  }
  showInfoModal("❤️ My Saved Wishlist", html);
}

function toggleCompare(name, price, oldPrice, specs) {
  const idx = compareList.findIndex(c => c.name === name);
  if (idx >= 0) {
    compareList.splice(idx, 1);
    showToast("Removed from Compare");
  } else {
    if (compareList.length >= 2) compareList.shift();
    compareList.push({ name, price, oldPrice, specs });
    showToast("⚖️ Added to Compare (" + compareList.length + "/2)");
  }
  document.getElementById("compare-count").innerText = compareList.length;
}

function openCompareModal() {
  if (compareList.length < 2) {
    showInfoModal("⚖️ Compare Products", "<p style='text-align:center; padding:16px; color:#4b5563;'>Tulna karne ke liye kisi bhi 2 products par <b>&#9878;&#65039;</b> button dabayein!</p>");
    return;
  }
  const [p1, p2] = compareList;
  const html = `
    <table style="width:100%; border-collapse:collapse; font-size:13px; text-align:left;">
      <tr style="background:#f3f4f6;"><th style="padding:8px;">Feature</th><th style="padding:8px;">${p1.name}</th><th style="padding:8px;">${p2.name}</th></tr>
      <tr><td style="padding:8px; border-bottom:1px solid #eee;"><b>Offer Price</b></td><td style="padding:8px; color:#16a34a; font-weight:bold;">&#8377;${p1.price}</td><td style="padding:8px; color:#16a34a; font-weight:bold;">&#8377;${p2.price}</td></tr>
      <tr><td style="padding:8px; border-bottom:1px solid #eee;"><b>MRP</b></td><td style="padding:8px;"><del>&#8377;${p1.oldPrice}</del></td><td style="padding:8px;"><del>&#8377;${p2.oldPrice}</del></td></tr>
      <tr><td style="padding:8px;"><b>Highlights</b></td><td style="padding:8px;">${p1.specs}</td><td style="padding:8px;">${p2.specs}</td></tr>
    </table>
  `;
  showInfoModal("⚖️ Side-by-Side Comparison", html);
}

function addRecentlyViewed(title, price, oldPrice, desc) {
  recentlyViewed = recentlyViewed.filter(r => r.title !== title);
  recentlyViewed.unshift({ title, price, oldPrice, desc });
  recentlyViewed = recentlyViewed.slice(0, 6);
  localStorage.setItem("sb_recent", JSON.stringify(recentlyViewed));
  renderRecentlyViewed();
}

function renderRecentlyViewed() {
  const box = document.getElementById("recently-viewed-box");
  const list = document.getElementById("recently-viewed-list");
  if (!box || !list || recentlyViewed.length === 0) return;

  box.style.display = "block";
  list.innerHTML = "";
  recentlyViewed.forEach(item => {
    list.innerHTML += `
      <div class="mini-deal-card" onclick="openQuickProduct('${item.title.replace(/'/g, "\\'")}', ${item.price}, ${item.oldPrice}, '${item.desc.replace(/'/g, "\\'")}')">
        <div class="mini-img">&#128717;</div>
        <p>${item.title}</p>
        <b>&#8377;${item.price}</b>
      </div>
    `;
  });
}

// ================= 7. PRODUCT DETAIL MODAL & VARIANTS =================
function openProductDetail(el) {
  const card = el.closest(".product-card");
  const title = card.querySelector("h4").innerText;
  const imgSrc = card.querySelector("img").src;
  const desc = card.getAttribute("data-desc") || card.querySelector(".card-sub").innerText;
  const priceText = card.querySelector(".price-now").innerText;
  const mrpText = card.querySelector(".price-old").innerText;
  const price = Number(priceText.replace(/[^0-9]/g, ""));
  const oldPrice = Number(mrpText.replace(/[^0-9]/g, ""));
  const isOut = card.querySelector(".add-btn").disabled;

  activeModalProduct = { title, price, oldPrice, desc, img: imgSrc };
  addRecentlyViewed(title, price, oldPrice, desc);

  document.getElementById("pm-title").innerText = title;
  doc