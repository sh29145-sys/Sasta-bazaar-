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

// Firebase Database चालू करें
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

let cart = JSON.parse(localStorage.getItem("sasta_bazaar_cart")) || [];
let currentCategory = "all";

updateBadge();

function saveCart() {
  localStorage.setItem("sasta_bazaar_cart", JSON.stringify(cart));
  updateBadge();
}

function updateBadge() {
  let totalQty = 0;
  for (let i = 0; i < cart.length; i++) {
    totalQty += cart[i].qty;
  }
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
  if (!found) {
    cart.push({ name: productName, price: price, qty: 1 });
  }
  saveCart();

  let toast = document.getElementById("toast");
  toast.innerText = "\u2705 " + productName + " added! Total: \u20B9" + getTotal();
  toast.className = "show";
  setTimeout(function() { toast.className = ""; }, 2000);
}

function getTotal() {
  let total = 0;
  for (let i = 0; i < cart.length; i++) {
    total += cart[i].price * cart[i].qty;
  }
  return total;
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
  itemsDiv.innerHTML = "";

  if (cart.length === 0) {
    itemsDiv.innerHTML = "<p style='color:#777; text-align:center;'>Aapka cart abhi khali hai!</p>";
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

  document.getElementById("modal-total").innerText = "Total: \u20B9" + getTotal();
  checkoutSection.style.display = "block";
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
  let name = document.getElementById("cust-name").value.trim();
  let phone = document.getElementById("cust-phone").value.trim();
  let address = document.getElementById("cust-address").value.trim();

  if (name === "" || phone === "" || address === "") {
    alert("Kripya apna Naam, Mobile Number aur Pura Pata bharein!");
    return;
  }

  let orderId = Math.floor(1000 + Math.random() * 9000);
  let finalTotal = getTotal();

  let msg = "*New Order - Sasta Bazaar*\n";
  msg += "Order ID: #SB" + orderId + "\n";
  msg += "Name: " + name + "\n";
  msg += "Phone: " + phone + "\n";
  msg += "Address: " + address + "\n\n*Items:*\n";

  for (let i = 0; i < cart.length; i++) {
    msg += (i + 1) + ". " + cart[i].name + " (x" + cart[i].qty + ") - Rs." + (cart[i].price * cart[i].qty) + "\n";
  }
  msg += "\n*Total Bill: Rs." + finalTotal + " (COD)*";
  // ऑर्डर को Firebase Firestore में सेव करें
  db.collection("orders").add({
    orderId: "#SB" + orderId,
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
    <h3>Order Ready!</h3>
    <p>Shukriya <b>${name}</b>! Order ID: <b>#SB${orderId}</b><br>Total Bill: <b>\u20B9${finalTotal}</b></p>
    <a href="${waLink}" target="_blank" class="whatsapp-btn" style="margin-bottom:10px;">Open WhatsApp to Send Order</a>
    <button class="shop-btn" style="width:100%;" onclick="closeCart()">Continue Shopping</button>
  `;

  cart = [];
  saveCart();
  document.getElementById("cust-name").value = "";
  document.getElementById("cust-phone").value = "";
  document.getElementById("cust-address").value = "";
}

function setCategory(category, btn) {
  currentCategory = category;
  let buttons = document.getElementsByClassName("cat-btn");
  for (let i = 0; i < buttons.length; i++) {
    buttons[i].classList.remove("active");
  }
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

    if (matchesSearch && matchesCategory) {
      cards[i].style.display = "flex";
    } else {
      cards[i].style.display = "none";
    }
  }
}

function scrollToDeals() {
  document.getElementById("deals").scrollIntoView({ behavior: "smooth" });
}
