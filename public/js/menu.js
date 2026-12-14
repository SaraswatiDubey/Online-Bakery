const productContainer = document.getElementById("product-container");

const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const minPriceInput = document.getElementById("min-price");
const maxPriceInput = document.getElementById("max-price");
const sortSelect = document.getElementById("sort-products");

// Store all products fetched from the database
let allProducts = [];
const cartCountElement = document.getElementById("cart-count");

// Fetch and update cart count
async function updateCartCount() {
    try {
        const response = await window.api.get("/cart");

        const cartItems = response.data.cartItems;

        const totalItems = cartItems.reduce(
            (total, item) => total + Number(item.quantity),
            0
        );

        cartCountElement.textContent = totalItems;
        localStorage.setItem("cartCount", totalItems);

    } catch (error) {
        console.error("Unable to fetch cart count:", error);
    }
}

// Fetch products from the API
async function loadProducts() {
    try {
        const response = await window.api.get("/products");

        allProducts = response.data;

        // Populate category dropdown
        loadCategories();

        // Display all products initially
        displayProducts(allProducts);

    } catch (error) {
        console.error("Error loading products:", error);

        productContainer.textContent =
            "Unable to load products. Please try again later.";
    }
}

// Load unique categories
function loadCategories() {
    const categories = [
        ...new Set(allProducts.map(product => product.category))
    ];

    categories.forEach(category => {
        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        categoryFilter.appendChild(option);
    });
}

// Display products
function displayProducts(products) {
    productContainer.innerHTML = "";

    if (products.length === 0) {
        productContainer.textContent = "No products found.";
        return;
    }

    products.forEach(product => {
        const card = document.createElement("div");
        card.className = "product-card";

        const name = document.createElement("h3");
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
            ? `Stock: ${product.stock}`
            : "Out of stock";

        if (
            product.image_url &&
            product.image_url.startsWith("https://") &&
            !product.image_url.includes("example.com")
        ) {
            const image = document.createElement("img");

            image.src = product.image_url;
            image.alt = product.name;
            image.width = 180;
            image.onerror = () => image.remove();

            card.appendChild(image);
        }

       // View Details button
const detailsButton = document.createElement("button");

detailsButton.textContent = "View Details";

detailsButton.addEventListener("click", () => {
    window.location.href = `/product-details.html?id=${product.id}`;
});

// Add to Cart button
const cartButton = document.createElement("button");

cartButton.textContent = "Add to Cart";

cartButton.addEventListener("click", async () => {
    try {
       const response = await window.api.post("/cart", {
    itemId: product.id
});

        alert(response.data.message || "Product added to cart!");
        await updateCartCount();

    } catch (error) {
        console.error("Add to Cart error:", error);

        alert(
            error.response?.data?.message ||
            "Unable to add product to cart."
        );
    }
});

card.append(
    name,
    price,
    category,
    rating,
    description,
    stock,
    detailsButton,
    cartButton
);
        productContainer.appendChild(card);
    });
}

// Search, filter and sort products
function filterProducts() {
    const searchValue = searchInput.value.toLowerCase().trim();

    const selectedCategory = categoryFilter.value;

    const minPrice = minPriceInput.value === ""
        ? null
        : Number(minPriceInput.value);

    const maxPrice = maxPriceInput.value === ""
        ? null
        : Number(maxPriceInput.value);

    const sortValue = sortSelect.value;

    if (
        minPrice !== null &&
        maxPrice !== null &&
        minPrice > maxPrice
    ) {
        productContainer.textContent =
            "Minimum price cannot exceed maximum price.";
        return;
    }

    // Search and filter
    let filteredProducts = allProducts.filter(product => {

        const matchesSearch = product.name
            .toLowerCase()
            .includes(searchValue);

        const matchesCategory =
            selectedCategory === "all" ||
            product.category === selectedCategory;

        const price = Number(product.price);

        const matchesMinPrice =
            minPrice === null || price >= minPrice;

        const matchesMaxPrice =
            maxPrice === null || price <= maxPrice;

        return (
            matchesSearch &&
            matchesCategory &&
            matchesMinPrice &&
            matchesMaxPrice
        );
    });

    // Sort products
    if (sortValue === "low-high") {
        filteredProducts.sort(
            (a, b) => Number(a.price) - Number(b.price)
        );
    }

    if (sortValue === "high-low") {
        filteredProducts.sort(
            (a, b) => Number(b.price) - Number(a.price)
        );
    }

    // Display filtered products
    displayProducts(filteredProducts);
}

// Event listeners
searchInput.addEventListener("input", filterProducts);

categoryFilter.addEventListener("change", filterProducts);

minPriceInput.addEventListener("input", filterProducts);

maxPriceInput.addEventListener("input", filterProducts);

sortSelect.addEventListener("change", filterProducts);

// Start loading products and cart count
loadProducts();
updateCartCount();

// Refresh cart count whenever user returns to menu
window.addEventListener("pageshow", () => {
    updateCartCount();
});