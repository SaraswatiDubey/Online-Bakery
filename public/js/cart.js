const cartContainer = document.getElementById("cart-container");
const cartSummary = document.getElementById("cart-summary");


// Update cart count in menu navigation
function updateMenuCartCount(cartItems) {
    const totalItems = cartItems.reduce(
        (total, item) => total + Number(item.quantity),
        0
    );

    localStorage.setItem("cartCount", totalItems);
}

// Fetch cart items
async function loadCart() {
    try {
        const response = await window.api.get("/cart");

        displayCart(response.data.cartItems);
        updateMenuCartCount(response.data.cartItems);

    } catch (error) {
        console.error("Error loading cart:", error);

        if (error.response?.status === 401) {
            cartContainer.textContent =
                "Please login to view your cart.";
        } else {
            cartContainer.textContent =
                "Unable to load your cart.";
        }
    }
}

// Display cart products
function displayCart(cartItems) {
    cartContainer.innerHTML = "";
    cartSummary.innerHTML = "";

    if (cartItems.length === 0) {
        cartContainer.textContent = "Your cart is empty.";
        return;
    }

    let totalAmount = 0;

    cartItems.forEach(item => {

        const itemTotal =
            Number(item.price) * Number(item.quantity);

        totalAmount += itemTotal;

        const card = document.createElement("div");
        card.className = "cart-item";

        // Product image
        if (item.image_url) {
            const image = document.createElement("img");

            image.src = item.image_url;
            image.alt = item.name;
            image.onerror = () => image.remove();

            card.appendChild(image);
        }

        // Product name
        const name = document.createElement("h3");
        name.textContent = item.name;

        // Product price
        const price = document.createElement("p");
        price.textContent = `Price: ₹${item.price}`;

        // Quantity display
        const quantity = document.createElement("p");
        quantity.textContent = `Quantity: ${item.quantity}`;

        // Subtotal
        const subtotal = document.createElement("p");
        subtotal.textContent = `Subtotal: ₹${itemTotal}`;

        // Increase quantity button
        const increaseButton = document.createElement("button");
        increaseButton.textContent = "+";

        increaseButton.addEventListener("click", () => {
            updateQuantity(item.item_id, item.quantity + 1);
        });

        // Decrease quantity button
        const decreaseButton = document.createElement("button");
        decreaseButton.textContent = "-";
        decreaseButton.disabled = item.quantity <= 1;

        decreaseButton.addEventListener("click", () => {
            updateQuantity(item.item_id, item.quantity - 1);
        });

        // Remove button
        const removeButton = document.createElement("button");
        removeButton.textContent = "Remove";

        removeButton.addEventListener("click", () => {
            removeCartItem(item.item_id);
        });

        card.append(
            name,
            price,
            quantity,
            increaseButton,
            decreaseButton,
            subtotal,
            removeButton
        );

        cartContainer.appendChild(card);
    });

    // Total amount
    const total = document.createElement("h2");
    total.textContent = `Total Amount: ₹${totalAmount}`;

    cartSummary.appendChild(total);
}

// Update quantity
async function updateQuantity(itemId, quantity) {
    try {
        await window.api.patch(`/cart/${itemId}`, {
            quantity: quantity
        });

        loadCart();

    } catch (error) {
        console.error("Update quantity error:", error);

        alert(
            error.response?.data?.message ||
            "Unable to update quantity."
        );
    }
}

// Remove product
async function removeCartItem(itemId) {
    const confirmRemove = confirm(
        "Are you sure you want to remove this product?"
    );

    if (!confirmRemove) return;

    try {
        await window.api.delete(`/cart/${itemId}`);

        alert("Product removed successfully!");

        loadCart();

    } catch (error) {
        console.error("Remove product error:", error);

        alert(
            error.response?.data?.message ||
            "Unable to remove product."
        );
    }
}
// Navigate to checkout page
const checkoutButton = document.getElementById("checkout-button");

checkoutButton.addEventListener("click", async () => {
    try {
        const response = await window.api.get("/cart");

        const cartItems = response.data.cartItems;

        if (cartItems.length === 0) {
            alert("Your cart is empty. Please add products first.");
            return;
        }

        window.location.href = "/checkout.html";

    } catch (error) {
        console.error("Checkout navigation error:", error);
        alert("Unable to proceed to checkout. Please try again.");
    }
});
// Load cart when page opens
loadCart();