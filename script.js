let shopWhatsAppNumber = "919876543210";

// Firebase Configuration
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

updateBadge();
loadLiveProducts();

// Admin से जोड़े गए लाइव प्रोडक्ट्स लोड करें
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
        <div class="card dynamic-product" data-category="${cat}" data-desc="${desc.replace(/"/g, '&quot;')}">
          <span class="discount-badge">${discount}% OFF</span>
          ${outOfStock ? '<span class="out-of-stock-badge">Out of Stock</span>' : ''}
          <img class="product-img" onclick="openProductDetail(this)" alt="${p.name}" src="${p.image}">
          <h4 onclick="openProductDetail(this)">${p.name}</h4>
          <p class="desc">${desc.substring(0, 32)}${desc.length > 32 ? '...' : ''}</p>
          <div class="price-row">
            <span class="mrp">&#8377;${oldPrice}</span>
            <span class="price">&#8377;${price}</span>
          </div>
          <button class="cart-btn" ${outOfStock ? 'disabled' : `onclick="addToCart('${safeName}', ${price})"`}>
            ${outOfStock ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
      `;
      container.insertAdjacentHTML("afterbegin", cardHTML);
    });

    filterProducts();
  });
}

// Product Detail Popup खोलें
function openProductDetail(el) {
  const card = el.closest(".card");
  const title = card.querySelector("h4").innerText;
  const imgSrc = card.querySelector("img").src;
  const desc = card.getAttribute("data-desc") || card.querySelector(".desc").innerText;
  const mrp = card.querySelector(".mrp").innerText;
  const priceText = card.querySelector(".price").innerText;
  const numericPrice = Number(priceText.replace(/[^0-9]/g, ""));
  const isOut = card.querySelector(".cart-btn").disabled;

  document.getElementById("pm-title").innerText = title;
  document.getElementById("pm-img").src = imgSrc;
  document.getElementById("pm-desc").innerText = desc;
  document.getElementById("pm-mrp").innerText = mrp;
  document.getElementById("pm-price").innerText = priceText;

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

function closeProductDetail() {
  document.getElementById("product-modal").style.display = "none";
}

// Order Tracking Modal
function openTrackModal() {
  document.getElementById("track-result").innerHTML = "";
  document.getElementById("track-modal").style.display = "flex";
}

function closeTrackModal() {
  document.getElementById("track-modal").style.display = "none";
}

function trackOrder() {
  const queryVal = document.getElementById("track-input").value.trim().toLowerCase();
  const resDiv = document.getElementById("track-result");
  if (!queryVal) {
    resDiv.innerHTML = "<p style='color:red;'>Kripya Order ID ya Mobile Number likhein.</p>";
    return;
  }
  resDiv.innerHTML = "<p>Order khoja ja raha hai...</p>";

  db.collection("orders").get().then(snapshot => {
    let foundHTML = "";
    snapshot.forEach(doc => {
      const o = doc.data();
      const oid = (o.orderId || "").toLowerCase();
      const phone = (o.phone || "").toLowerCase();
      if (oid.includes(queryVal) || phone.includes(queryVal)) {
        foundHTML += `
          <div style="border:1px solid #cbd5e1; padding:10px; border-radius:8px; margin-bottom:8px; background:#f8fafc;">
            <b>Order ID: ${o.orderId}</b><br>
            <span style="color:#16a34a; font-weight:bold;">Status: ${o.status || "New Order"}</span><br>
            <small>Total: &#8377;${o.totalAmount} | ${o.orderTime || ""}</small>
          </div>
        `;
      }
    });
    resDiv.innerHTML = foundHTML || "<p style='color:#dc2626;'>Is ID ya Number se koi order nahi mila.</p>";
  });
}

function saveCart() {
  localStorage.setItem("sasta_bazaar_cart", JSON.stringify(cart));
  updateBadge();
}

function updateBadge() {
  let totalQty = 0;
  for (let i = 0; i < cart.length; i++) totalQty += cart[i].qty;
  document.getElementById("cart-count").innerText = totalQty;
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
  if (!found) cart.push({ name: productName, price: price, qty: 1 });
  saveCart();

  let toast = document.getElementById("toast");
  toast.innerText = "\u2705 " + productName + " added!";
  toast.className = "show";
  setTimeout(() => { toast.className = ""; }, 2000);
}

function getSubtotal() {
  let total = 0;
  for (let i = 0; i < cart.length; i++) total += cart[i].price * cart[i].qty;
  return total;
}

function applyCoupon() {
  const code = document.getElementById("coupon-input").value.trim().toUpperCase();
  if (code === "SASTA50") {
    appliedDiscount = 50;
    alert("🎉 Coupon Applied! ₹50 ki chhoot mil gayi!");
  } else {
    appliedDiscount = 0;
    alert("Invalid Coupon Code! SASTA50 try karein.");
  }
  renderCart();
}

function openCart() {
  document.getElementById("cart-body").style.display = "block";
  document.getElementById("order-success").style.display = "none";
  renderCart();
  document.getElementById("cart-modal").style.display = "flex";
}

function closeCart() {
  document.getElementById("cart-modal").style.display = "none";
}

function renderCart() {
  let itemsDiv = document.getElementById("cart-items");
  let checkoutSection = document.getElementById("checkout-section");
  let breakdownDiv = document.getElementById("bill-breakdown");
  itemsDiv.innerHTML = "";

  if (cart.length === 0) {
    itemsDiv.innerHTML = "<p style='color:#777; text-align:center;'>Aapka cart abhi khali hai!</p>";
    breakdownDiv.innerHTML = "";
    document.getElementById("modal-total").innerText = "Total: \u20B90";
    checkoutSection.style.display = "none";
    return;
  }

  for (let i = 0; i < cart.length; i++) {
    let itemTotal = cart[i].price * cart[i].qty;
    itemsDiv.innerHTML += `
      <div class="cart-item">
        <div style="flex:1;">
          <b>${cart[i].name}</b><br>
          <span style="color:#388e3c;">\u20B9${cart[i].price} x ${cart[i].qty} = \u20B9${itemTotal}</span>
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
    <div>Delivery Charge: <b>${delivery === 0 ? '<span style="color:green;">FREE</span>' : '&#8377;' + delivery}</b></div>
    ${discount > 0 ? `<div style="color:green;">Coupon Discount: <b>-&#8377;${discount}</b></div>` : ''}
  `;

  document.getElementById("modal-total").innerText = "Final Total: \u20B9" + grandTotal;
  checkoutSection.style.display = "block";
}

function changeQty(index, delta) {
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  saveCart();
  renderCart();
}

function placeOrder() {
  let name = document.getElementById("cust-name").value.trim();
  let phone = document.getElementById("cust-phone").value.trim();
  let address = document.getElementById("cust-address").value.trim();

  if (name === "" || phone === "" || address === "") {
    alert("Kripya apna Naam, Mobile Number aur Pura Pata bharein!");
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
  msg += "\n*Final Bill: Rs." + finalTotal + " (COD)*";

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

  let waLink = "https://wa.me/" + shopWhatsAppNumber + "?text=" + encodeURIComponent(msg);

  document.getElementById("cart-body").style.display = "none";
  let successDiv = document.getElementById("order-success");
  successDiv.style.display = "block";
  successDiv.innerHTML = `
    <div style="font-size:42px;">&#127881;</div>
    <h3>Order Placed!</h3>
    <p>Shukriya <b>${name}</b>!<br>Order ID: <b>${orderId}</b> (Ise Track karne ke liye save rakhein)<br>Total Bill: <b>\u20B9${finalTotal}</b></p>
    <a href="${waLink}" target="_blank" class="whatsapp-btn" style="margin-bottom:10px;">Send Details on WhatsApp</a>
    <button class="shop-btn" style="width:100%;" onclick="closeCart()">Continue Shopping</button>
  `;

  cart = [];
  appliedDiscount = 0;
  saveCart();
  document.getElementById("cust-name").value = "";
  document.getElementById("cust-phone").value = "";
  document.getElementById("cust-address").value = "";
}

function setCategory(category, btn) {
  currentCategory = category;
  let buttons = document.getElementsByClassName("cat-btn");
  for (let i = 0; i < buttons.length; i++) buttons[i].classList.remove("active");
  btn.classList.add("active");
  filterProducts();
}

function filterProducts() {
  let input = document.getElementById("search-input").value.toLowerCase();
  let cards = document.getElementsByClassName("card");

  for (let i = 0; i < cards.length; i++) {
    let title = cards[i].getElementsByTagName("h4")[0].innerText.toLowerCase();
    let cat = cards[i].getAttribute("data-category");
    let matchesSearch = title.includes(input);
    let matchesCategory = (currentCategory === "all" || cat === currentCategory);
    cards[i].style.display = (matchesSearch && matchesCategory) ? "flex" : "none";
  }
}

function scrollToDeals() {
  document.getElementById("deals").scrollIntoView({ behavior: "smooth" });
}
