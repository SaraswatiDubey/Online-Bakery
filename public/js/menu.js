const productContainer = document.getElementById("product-container");

async function loadProducts() {
    try {
        const response = await window.api.get("/products");

        const products = response.data;

        productContainer.innerHTML = "";

        if (products.length === 0) {
            productContainer.textContent = "No products available.";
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
            description.textContent = product.description || "No description available.";

            const stock = document.createElement("p");
            stock.textContent = product.stock > 0
                ? `Stock: ${product.stock}`
                : "Out of stock";

            if (product.image_url &&
                product.image_url.startsWith("https://") &&
                !product.image_url.includes("example.com")) {

                const image = document.createElement("img");
                image.src = product.image_url;
                image.alt = product.name;
                image.width = 180;
                image.onerror = () => image.remove();

                card.appendChild(image);
            }

            card.append(name, price, category, rating, description, stock);

            productContainer.appendChild(card);
        });

    } catch (error) {
        console.error("Error loading products:", error);

        productContainer.textContent =
            "Unable to load products. Please try again later.";
    }
}

loadProducts();