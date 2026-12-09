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

let cart = JSON.parse(localStorage.getItem("sasta_bazaar_cart")) || [];
let currentCategory = "all";
let appliedDiscount = 0;

// पेज लोड होते ही ज़रूरी फंक्शन चलाएं
initLocation();
updateBadge();
loadLiveProducts();
startBannerAutoSlide();

// ================= 1. BOTTOM NAVIGATION & VIEW SWITCHER =================
function switchView(viewName) {
  // सभी व्यू छिपाएं
  const views = document.querySelectorAll(".app-view");
  views.forEach(v => v.classList.remove("active-view"));

  // चुना हुआ व्यू दिखाएं
  const targetView = document.getElementById("view-" + viewName);
  if (targetView) {
    targetView.classList.add("active-view");
  }

  // नीचे वाले बार में एक्टिव बटन बदलें
  const navItems = document.querySelectorAll(".nav-item");
  navItems.forEach(n => n.classList.remove("active"));
  const activeNav = document.getElementById("nav-" + viewName);
  if (activeNav) {
    activeNav.classList.add("active");
  }

  // सीधे पेज के सबसे ऊपर ले जाएं
  window.scrollTo({ top: 0, behavior: "smooth" });

  // व्यू के हिसाब से डेटा अपडेट करें
  if (viewName === "cart") {
    document.getElementById("cart-body").style.display = "block";
    document.getElementById("order-success").style.display = "none";
    renderCart();
  } else if (viewName === "deals") {
    loadDealsView();
  }
}

// ================= 2. LOCATION / PINCODE SYSTEM =================
function initLocation() {
  const savedLoc = localStorage.getItem("sasta_bazaar_loc");
  if (savedLoc) {
    document.getElementById("user-location").innerText = savedLoc;
    const menuLoc = document.getElementById("menu-saved-loc");
    if (menuLoc) menuLoc.innerText = "Deliver to: " + savedLoc;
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
    showToast("📍 Location updated: " + cleanLoc);
  }
}

// ================= 3. SEARCH & CATEGORY FILTER =================
function handleSearch() {
  const inputEl = document.getElementById("search-input");
  const clearBtn = document.getElementById("clear-search");
  const query = inputEl.value.trim();

  clearBtn.style.display = query.length > 0 ? "block" : "none";

  // अगर यूज़र किसी दूसरे टैब (Menu/Orders) में है तो होम पेज पर लाएं
  const homeView = document.getElementById("view-home");
  if (!homeView.classList.contains("active-view") && query.length > 0) {
    switchView("home");
  }

  filterProducts();
}

function clearSearch() {
  document.getElementById("search-input").value = "";
  document.getElementById("clear-search").style.display = "none";
  filterProducts();
}

function selectCategory(category, el) {
  currentCategory = category;

  const catIcons = document.querySelectorAll(".icon-cat");
  catIcons.forEach(c => c.classList.remove("active"));
  if (el) el.classList.add("active");

  const heading = document.getElementById("products-heading");
  const titles = {
    all: "Recommended For You",
    mobiles: "Mobiles & Accessories",
    fashion: "Fashion, Shoes & Bags",
    electronics: "Electronics & Gadgets",
    home: "Home & Kitchen Essentials",
    daily: "Daily Needs & Groceries"
  };
  if (heading) heading.innerText = titles[category] || "Top Products";

  filterProducts();
}

function jumpToCategory(category) {
  switchView("home");
  const mapIndex = { all: 0, mobiles: 1, fashion: 2, electronics: 3, home: 4, daily: 5 };
  const idx = mapIndex[category] !== undefined ? mapIndex[category] : 0;
  const el = document.querySelectorAll(".icon-cat")[idx];
  selectCategory(category, el);
}

function filterProducts() {
  const input = document.getElementById("search-input").value.toLowerCase();
  const cards = document.querySelectorAll("#products-container .product-card");
  let visibleCount = 0;

  cards.forEach(card => {
    const title = card.querySelector("h4").innerText.toLowerCase();
    const sub = card.querySelector(".card-sub").innerText.toLowerCase();
    const cat = (card.getAttribute("data-category") || "").toLowerCase();

    const matchesSearch = title.includes(input) || sub.includes(input);
    const matchesCategory = currentCategory === "all" || cat === currentCategory;

    if (matchesSearch && matchesCategory) {
      card.style.display = "flex";
      visibleCount++;
    } else {
      card.style.display = "none";
    }
  });

  const countLabel = document.getElementById("product-count-label");
  if (countLabel) countLabel.innerText = visibleCount + " Items";
}

// ================= 4. LIVE FIREBASE PRODUCTS LOADER =================
function loadLiveProducts() {
  const container = document.getElementById("products-container");
  if (!container) return;

  db.collection("products").orderBy("createdAt", "desc").onSnapshot(snapshot => {
    const oldDynamic = container.querySelectorAll(".dynamic-product");
    oldDynamic.forEach(el => el.remove());

    snapshot.forEach(doc => {
      const p = doc.data();
      const cat = (p.category || "electronics").toLowerCase();
      const oldPrice = Number(p.oldPrice) || (Number(p.price) + 300);
      const price = Number(p.price) || 0;
      const discount = oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 20;
      const safeName = String(p.name || "Product").replace(/'/g, "\\'");
      const desc = p.description || p.category || "Premium Quality Product";
      const outOfStock = p.inStock === false;

      const cardHTML = `
        <div class="product-card dynamic-product" data-category="${cat}" data-desc="${desc.replace(/"/g, '&quot;')}">
          <span class="discount-tag">${discount}% OFF</span>
          ${outOfStock ? '<span class="out-of-stock-badge">Out of Stock</span>' : ''}
          <div class="img-box" onclick="openProductDetail(this)">
            <img alt="${p.name}" src="${p.image}">
          </div>
          <div class="card-body">
            <h4 onclick="openProductDetail(this)">${p.name}</h4>
            <p class="card-sub">${desc.substring(0, 30)}${desc.length > 30 ? '...' : ''}</p>
            <div class="price-line">
              <span class="price-now">&#8377;${price}</span>
              <span class="price-old">&#8377;${oldPrice}</span>
            </div>
            <div class="free-del-tag">${price >= 499 ? '&#10003; Free Delivery' : '+ &#8377;40 Delivery'}</div>
            <button class="add-btn" ${outOfStock ? 'disabled' : `onclick="addToCart('${safeName}', ${price})"`}>
              ${outOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>
          </div>
        </div>
      `;
      container.insertAdjacentHTML("afterbegin", cardHTML);
    });

    filterProducts();
  });
}

// Top Deals पेज भरें
function loadDealsView() {
  const dealsBox = document.getElementById("deals-list-container");
  const homeCards = document.querySelectorAll("#products-container .product-card");
  if (!dealsBox) return;

  dealsBox.innerHTML = "";
  homeCards.forEach(card => {
    dealsBox.appendChild(card.cloneNode(true));
  });
}

// ================= 5. PRODUCT DETAIL POPUP =================
function openProductDetail(el) {
  const card = el.closest(".product-card");
  const title = card.querySelector("h4").innerText;
  const imgSrc = card.querySelector("img").src;
  const desc = card.getAttribute("data-desc") || card.querySelector(".card-sub").innerText;
  const priceText = card.querySelector(".price-now").innerText;
  const mrpText = card.querySelector(".price-old").innerText;
  const numericPrice = Number(priceText.replace(/[^0-9]/g, ""));
  const isOut = card.querySelector(".add-btn").disabled;

  document.getElementById("pm-title").innerText = title;
  document.getElementById("pm-img").src = imgSrc;
  document.getElementById("pm-desc").innerText = desc;
  document.getElementById("pm-price").innerText = priceText;
  document.getElementById("pm-mrp").innerText = mrpText;

  const btn = document.getElementById("pm-add-btn");
  if (isOut) {
    btn.disabled = true;
    btn.innerText = "Out of Stock";
  } else {
    btn.disabled = false;
    btn.innerHTML = "&#128722; Add to Cart";
    btn.onclick = function() {
      addToCart(title, numericPrice);
      closeProductDetail();
    };
  }

  document.getElementById("product-modal").style.display = "flex";
}

function openQuickProduct(title, price, oldPrice, desc) {
  document.getElementById("pm-title").innerText = title;
  document.getElementById("pm-img").src = "https://via.placeholder.com/200x200?text=" + encodeURIComponent(title);
  document.getElementById("pm-desc").innerText = desc;
  document.getElementById("pm-price").innerText = "₹" + price;
  document.getElementById("pm-mrp").innerText = "₹" + oldPrice;

  const btn = document.getElementById("pm-add-btn");
  btn.disabled = false;
  btn.innerHTML = "&#128722; Add to Cart";
  btn.onclick = function() {
    addToCart(title, price);
    closeProductDetail();
  };

  document.getElementById("product-modal").style.display = "flex";
}

function closeProductDetail() {
  document.getElementById("product-modal").style.display = "none";
}

// ================= 6. CART, COUPON & CHECKOUT =================
function saveCart() {
  localStorage.setItem("sasta_bazaar_cart", JSON.stringify(cart));
  updateBadge();
}

function updateBadge() {
  let totalQty = 0;
  for (let i = 0; i < cart.length; i++) {
    totalQty += cart[i].qty;
  }
  const badge = document.getElementById("cart-count");
  if (badge) badge.innerText = totalQty;
}

function addToCart(productName, price) {
  let found = false;
  for (let i = 0; i < cart.length; i++) {
    if (cart[i].name === productName) {
      cart[i].qty += 1;
      found = true;
      break;
    }
  }
  if (!found) {
    cart.push({ name: productName, price: price, qty: 1 });
  }
  saveCart();
  showToast("✅ " + productName + " added to Cart!");
}

function getSubtotal() {
  let total = 0;
  for (let i = 0; i < cart.length; i++) {
    total += cart[i].price * cart[i].qty;
  }
  return total;
}

function copyCoupon() {
  if (navigator.clipboard) {
    navigator.clipboard.writeText("SASTA50");
  }
  showToast("🎟️ Coupon SASTA50 copied!");
}

function applyCoupon() {
  const code = document.getElementById("coupon-input").value.trim().toUpperCase();
  if (code === "SASTA50") {
    appliedDiscount = 50;
    showToast("🎉 Coupon Applied! ₹50 OFF");
  } else {
    appliedDiscount = 0;
    alert("Invalid Coupon! Code SASTA50 dalein.");
  }
  renderCart();
}

function renderCart() {
  const itemsDiv = document.getElementById("cart-items");
  const couponSec = document.getElementById("coupon-section");
  const checkoutSec = document.getElementById("checkout-section");
  const breakdownDiv = document.getElementById("bill-breakdown");
  itemsDiv.innerHTML = "";

  if (cart.length === 0) {
    itemsDiv.innerHTML = `
      <div style="text-align:center; padding:24px 10px;">
        <div style="font-size:44px; margin-bottom:8px;">&#128722;</div>
        <h3 style="margin-bottom:6px;">Aapka Cart Khali Hai!</h3>
        <p style="color:#6b7280; font-size:13px; margin-bottom:14px;">Home page par jaakar apni pasand ka saaman chunein.</p>
        <button class="primary-app-btn" onclick="switchView('home')">&#127968; Start Shopping</button>
      </div>
    `;
    couponSec.style.display = "none";
    checkoutSec.style.display = "none";
    return;
  }

  for (let i = 0; i < cart.length; i++) {
    const itemTotal = cart[i].price * cart[i].qty;
    itemsDiv.innerHTML += `
      <div class="cart-item">
        <div style="flex:1;">
          <b>${cart[i].name}</b><br>
          <span style="color:#16a34a; font-weight:600;">&#8377;${cart[i].price} x ${cart[i].qty} = &#8377;${itemTotal}</span>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeQty(${i}, -1)">-</button>
          <b>${cart[i].qty}</b>
          <button class="qty-btn" onclick="changeQty(${i}, 1)">+</button>
        </div>
      </div>
    `;
  }

  const sub = getSubtotal();
  const delivery = sub >= 499 ? 0 : 40;
  const discount = sub > appliedDiscount ? appliedDiscount : 0;
  const grandTotal = sub + delivery - discount;

  breakdownDiv.innerHTML = `
    <div>Items Total: <b>&#8377;${sub}</b></div>
    <div>Delivery Fee: <b>${delivery === 0 ? '<span style="color:#16a34a;">FREE</span>' : '&#8377;' + delivery}</b></div>
    ${discount > 0 ? `<div style="color:#16a34a;">Coupon (SASTA50): <b>-&#8377;${discount}</b></div>` : ''}
  `;

  document.getElementById("modal-total").innerText = "Grand Total: ₹" + grandTotal;
  couponSec.style.display = "block";
  checkoutSec.style.display = "block";
}

function changeQty(index, delta) {
  cart[index].qty += delta;
  if (cart[index].qty <= 0) {
    cart.splice(index, 1);
  }
  saveCart();
  renderCart();
}

function placeOrder() {
  const name = document.getElementById("cust-name").value.trim();
  const phone = document.getElementById("cust-phone").value.trim();
  const address = document.getElementById("cust-address").value.trim();

  if (name === "" || phone === "" || address === "") {
    alert("Kripya apna Pura Naam, Mobile Number aur Address bharein!");
    return;
  }

  const sub = getSubtotal();
  const delivery = sub >= 499 ? 0 : 40;
  const discount = sub > appliedDiscount ? appliedDiscount : 0;
  const finalTotal = sub + delivery - discount;
  const orderId = "#SB" + Math.floor(1000 + Math.random() * 9000);

  let msg = "*New Order - Sasta Bazaar*\n";
  msg += "Order ID: " + orderId + "\nName: " + name + "\nPhone: " + phone + "\nAddress: " + address + "\n\n*Items:*\n";
  for (let i = 0; i < cart.length; i++) {
    msg += (i + 1) + ". " + cart[i].name + " (x" + cart[i].qty + ") - Rs." + (cart[i].price * cart[i].qty) + "\n";
  }
  msg += "\n*Final Bill: Rs." + finalTotal + " (Cash on Delivery)*";

  db.collection("orders").add({
    orderId: orderId,
    customerName: name,
    phone: phone,
    address: address,
    items: cart,
    totalAmount: finalTotal,
    status: "New Order",
    orderTime: new Date().toLocaleString()
  });

  const waLink = "https://wa.me/" + shopWhatsAppNumber + "?text=" + encodeURIComponent(msg);

  document.getElementById("cart-body").style.display = "none";
  const successDiv = document.getElementById("order-success");
  successDiv.style.display = "block";
  successDiv.innerHTML = `
    <div style="font-size:48px; margin-bottom:8px;">&#127881;</div>
    <h2 style="color:#16a34a; margin-bottom:6px;">Order Confirmed!</h2>
    <p style="font-size:14px; color:#374151; line-height:1.5; margin-bottom:14px;">
      Shukriya <b>${name}</b>!<br>
      Aapka Order ID: <b>${orderId}</b><br>
      Total Payable (COD): <b>&#8377;${finalTotal}</b>
    </p>
    <a href="${waLink}" target="_blank" class="whatsapp-order-btn" style="margin-bottom:10px;">&#128172; Send Order on WhatsApp</a>
    <button class="primary-app-btn" onclick="switchView('home')">&#127968; Back to Home Page</button>
  `;

  cart = [];
  appliedDiscount = 0;
  saveCart();
  document.getElementById("cust-name").value = "";
  document.getElementById("cust-phone").value = "";
  document.getElementById("cust-address").value = "";
}

// ================= 7. ORDER TRACKING & SUPPORT =================
function trackOrder() {
  const queryVal = document.getElementById("track-input").value.trim().toLowerCase();
  const resDiv = document.getElementById("track-result");
  if (!queryVal) {
    resDiv.innerHTML = "<p style='color:#dc2626; font-size:13px;'>Kripya Order ID ya Mobile Number dalein.</p>";
    return;
  }

  resDiv.innerHTML = "<p style='font-size:13px; color:#6b7280;'>Order status check kiya ja raha hai...</p>";

  db.collection("orders").get().then(snapshot => {
    let foundHTML = "";
    snapshot.forEach(doc => {
      const o = doc.data();
      const oid = (o.orderId || "").toLowerCase();
      const phone = (o.phone || "").toLowerCase();
      if (oid.includes(queryVal) || phone.includes(queryVal)) {
        foundHTML += `
          <div style="border:1px solid #cbd5e1; padding:12px; border-radius:10px; margin-bottom:10px; background:#f8fafc;">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <b>${o.orderId}</b>
              <span style="background:#dcfce7; color:#166534; padding:2px 8px; border-radius:4px; font-size:12px; font-weight:bold;">${o.status || "New Order"}</span>
            </div>
            <div style="font-size:13px; color:#374151;">Customer: ${o.customerName}</div>
            <div style="font-size:13px; color:#374151;">Total Bill: <b>&#8377;${o.totalAmount}</b></div>
            <div style="font-size:11.5px; color:#6b7280; margin-top:4px;">Date: ${o.orderTime || ""}</div>
          </div>
        `;
      }
    });
    resDiv.innerHTML = foundHTML || "<p style='color:#dc2626; font-size:13px;'>Is ID ya Number se koi order nahi mila.</p>";
  });
}

function contactSupport() {
  const msg = encodeURIComponent("Namaste Sasta Bazaar! Mujhe shopping ke baare mein jankari chahiye.");
  window.open("https://wa.me/" + shopWhatsAppNumber + "?text=" + msg, "_blank");
}

// ================= 8. AUTO SLIDE BANNER & TOAST =================
function startBannerAutoSlide() {
  const slider = document.getElementById("banner-slider");
  if (!slider) return;
  let slideIdx = 0;
  setInterval(() => {
    slideIdx = (slideIdx + 1) % 3;
    slider.scrollTo({ left: slideIdx * (slider.clientWidth * 0.88), behavior: "smooth" });
  }, 4000);
}

function showToast(text) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.innerText = text;
  toast.className = "show";
  setTimeout(() => { toast.className = ""; }, 2200);
}
