const productDetailsContainer = document.getElementById(
    "product-details-container"
);

// Get product ID from URL
const params = new URLSearchParams(window.location.search);
const productId = params.get("id");

// Fetch individual product
async function loadProductDetails() {
    try {
        if (!productId || !/^\d+$/.test(productId)) {
            productDetailsContainer.textContent = "Invalid product ID.";
            return;
        }

        const response = await window.api.get(`/products/${productId}`);

        const product = response.data.product ?? response.data;

        if (!product || !product.id) {
            productDetailsContainer.textContent = "Product not found.";
            return;
        }

        displayProductDetails(product);

    } catch (error) {
        console.error("Error loading product details:", error);

        if (error.response?.status === 404) {
            productDetailsContainer.textContent = "Product not found.";
        } else {
            productDetailsContainer.textContent =
                "Unable to load product details. Please try again later.";
        }
    }
}

// Display product information
function displayProductDetails(product) {
    productDetailsContainer.innerHTML = "";

    const card = document.createElement("div");
    card.className = "product-details-card";

    const name = document.createElement("h2");
    name.textContent = product.name;

    const price = document.createElement("p");
    price.textContent = `Price: ₹${product.price}`;

    const category = document.createElement("p");
    category.textContent = `Category: ${product.category}`;

    const rating = document.createElement("p");
    rating.textContent = `Rating: ${product.rating ?? "Not rated"}`;

    const description = document.createElement("p");
    description.textContent =
        product.description || "No description available.";

    const stock = document.createElement("p");
    stock.textContent = product.stock > 0
        ? `Available Stock: ${product.stock}`
        : "Out of stock";

    if (
        product.image_url &&
        product.image_url.startsWith("https://") &&
        !product.image_url.includes("example.com")
    ) {
        const image = document.createElement("img");

        image.src = product.image_url;
        image.alt = product.name;
        image.width = 300;

        image.onerror = () => image.remove();

        card.appendChild(image);
    }

    card.append(name, price, category, rating, description, stock);

    productDetailsContainer.appendChild(card);
}

// Load product details
loadProductDetails();