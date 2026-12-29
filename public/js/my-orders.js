
document.addEventListener("DOMContentLoaded", async () => {

    const loading = document.getElementById("loading");
    const errorMessage = document.getElementById("error-message");
    const emptyOrders = document.getElementById("empty-orders");
    const ordersList = document.getElementById("orders-list");

    try {

        const response = await fetch("/api/orders", {
            method: "GET",
            credentials: "include"
        });

        if (response.status === 401) {
            window.location.href = "/login";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to fetch orders.");
        }

        const data = await response.json();

        loading.classList.add("hidden");

        if (!data.success) {
            throw new Error(data.message || "Something went wrong.");
        }

        if (data.orders.length === 0) {
            emptyOrders.classList.remove("hidden");
            return;
        }

        data.orders.forEach(order => {

            const orderCard = document.createElement("div");
            orderCard.classList.add("order-card");

            const orderDate = new Date(order.created_at).toLocaleString(
                "en-IN",
                {
                    dateStyle: "medium",
                    timeStyle: "short"
                }
            );

            const productsHTML = order.products.map(product => `
                <div class="product-item">
                    <div>
                        <h4>${escapeHTML(product.product_name || "Product unavailable")}</h4>
                        <p>Quantity: ${product.quantity}</p>
                    </div>

                    <span>₹${Number(product.price).toFixed(2)}</span>
                </div>
            `).join("");

            orderCard.innerHTML = `
                <div class="order-header">
                    <div>
                        <h3>Order #${order.order_id}</h3>
                        <p>${orderDate}</p>
                    </div>

                    <span class="order-status">
                        ${escapeHTML(order.status || "Pending")}
                    </span>
                </div>

                <div class="order-products">
                    ${productsHTML}
                </div>

                <div class="order-footer">
                    <strong>Total Amount</strong>
                    <strong>₹${Number(order.total_amount).toFixed(2)}</strong>
                </div>
            `;

            ordersList.appendChild(orderCard);
        });

    } catch (error) {

        console.error("Order history error:", error);

        loading.classList.add("hidden");

        errorMessage.textContent =
            "Unable to load your orders. Please try again later.";

        errorMessage.classList.remove("hidden");
    }

});


function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);

}