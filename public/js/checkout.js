const checkoutItems = document.getElementById("checkout-items");
const checkoutTotal = document.getElementById("checkout-total");

// Fetch cart items
async function loadCheckoutSummary() {
    try {
        const response = await window.api.get("/cart");

        const cartItems = response.data.cartItems;

        displayCheckoutSummary(cartItems);

    } catch (error) {
        console.error("Checkout summary error:", error);

        checkoutItems.textContent =
            "Unable to load order summary.";
    }
}

// Display checkout products
function displayCheckoutSummary(cartItems) {
    checkoutItems.innerHTML = "";
    checkoutTotal.innerHTML = "";

    if (cartItems.length === 0) {
        checkoutItems.textContent = "Your cart is empty.";
        return;
    }

    let totalAmount = 0;

    cartItems.forEach(item => {
        const itemTotal =
            Number(item.price) * Number(item.quantity);

        totalAmount += itemTotal;

        const product = document.createElement("div");

        const name = document.createElement("h3");
        name.textContent = item.name;

        const details = document.createElement("p");
        details.textContent =
            `₹${item.price} × ${item.quantity}`;

        const subtotal = document.createElement("p");
        subtotal.textContent = `Subtotal: ₹${itemTotal}`;

        product.append(name, details, subtotal);

        checkoutItems.appendChild(product);
    });

    const total = document.createElement("h2");

    total.textContent = `Total Amount: ₹${totalAmount}`;

    checkoutTotal.appendChild(total);
}

// Checkout form validation
const checkoutForm = document.getElementById("checkout-form");

checkoutForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const customerName =
        document.getElementById("customer-name").value.trim();

    const customerPhone =
        document.getElementById("customer-phone").value.trim();

    const customerEmail =
        document.getElementById("customer-email").value.trim();

    const deliveryAddress =
        document.getElementById("delivery-address").value.trim();

    const city =
        document.getElementById("city").value.trim();

    const pincode =
        document.getElementById("pincode").value.trim();

    // Name validation
    if (customerName.length < 3) {
        alert("Name must contain at least 3 characters.");
        return;
    }

    // Phone validation
    if (!/^[0-9]{10}$/.test(customerPhone)) {
        alert("Please enter a valid 10-digit phone number.");
        return;
    }

    // Email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
        alert("Please enter a valid email address.");
        return;
    }

    // Address validation
    if (deliveryAddress.length < 10) {
        alert("Address must contain at least 10 characters.");
        return;
    }

    // City validation
    if (city.length < 2) {
        alert("Please enter a valid city.");
        return;
    }

    // PIN code validation
    if (!/^[0-9]{6}$/.test(pincode)) {
        alert("Please enter a valid 6-digit PIN code.");
        return;
    }

   // Prepare customer details
const orderData = {
    customerName,
    customerPhone,
    customerEmail,
    deliveryAddress,
    city,
    pincode
};

// Send order to backend
try {
    const response = await window.api.post("/orders", orderData);

    alert(
        `Order placed successfully!\nOrder ID: ${response.data.orderId}`
    );

    window.location.href = "/menu.html";

} catch (error) {
    console.error("Place order error:", error);

    alert(
        error.response?.data?.message ||
        "Unable to place your order. Please try again."
    );
}
});

// Load summary when checkout page opens
loadCheckoutSummary();