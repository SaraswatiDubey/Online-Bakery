import express from "express";
import bodyParser from "body-parser";
import { dirname } from "path";
import pg from "pg";
import bcrypt from "bcrypt";
import passport from "passport";
import { Strategy } from "passport-local";
import GoogleStrategy from "passport-google-oauth2";
import session from "express-session";
import env from "dotenv";
import pgSession from "connect-pg-simple";
import path from "path";

import { fileURLToPath } from "url";
import axios from "axios";

env.config(); 

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
app.set("trust proxy", 1);
const port = process.env.PORT || 3000;

const API_URL =
  process.env.API_URL || "http://localhost:4000";

const saltRounds = 10;



app.use(express.urlencoded({ extended: true }));
const PgSession = pgSession(session);

app.use(
  session({
    store: new PgSession({
      conString:  `postgresql://${process.env.PG_USER}:${process.env.PG_PASSWORD}@${process.env.PG_HOST}:${process.env.PG_PORT}/${process.env.PG_DATABASE}${process.env.NODE_ENV === "production" ? "?sslmode=require" : ""}`,
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 7,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    },
  })
);




app.use(bodyParser.json());
app.set("view engine", "ejs");
app.use(passport.initialize());
app.use(passport.session());

// Protect direct access to cart.html
app.get("/cart.html", (req, res) => {
    if (!req.isAuthenticated()) {
        return res.redirect("/login");
    }

    return res.redirect("/cart");
});

// Protect direct access to checkout.html
app.get("/checkout.html", (req, res) => {
    if (!req.isAuthenticated()) {
        return res.redirect("/login");
    }

    return res.redirect("/checkout");
});
function ensureAuthenticated(req, res, next) {
    if (req.isAuthenticated()) {
        return next();
    }

    return res.redirect("/login");
}
// API: Fetch orders of the logged-in user
app.get("/api/orders", async (req, res) => {

    // Check authentication
    if (!req.isAuthenticated()) {
        return res.status(401).json({
            success: false,
            message: "Please login to view your orders."
        });
    }

    try {
        const result = await db.query(
            `SELECT
                o.id AS order_id,
                o.created_at,
                o.total_amount,
                o.status,

                COALESCE(
                    json_agg(
                        json_build_object(
                            'item_id', oi.item_id,
                            'product_name', i.name,
                            'quantity', oi.quantity,
                            'price', oi.price
                        ) ORDER BY oi.id
                    ) FILTER (WHERE oi.id IS NOT NULL),
                    '[]'::json
                ) AS products

            FROM orders o

            LEFT JOIN order_items oi
                ON o.id = oi.order_id

            LEFT JOIN items i
                ON oi.item_id = i.id

            WHERE o.user_id = $1

            GROUP BY o.id

            ORDER BY o.created_at DESC`,
            [req.user.id]
        );

        res.status(200).json({
            success: true,
            orders: result.rows
        });

    } catch (err) {
        console.error("Error fetching order history:", err);

        res.status(500).json({
            success: false,
            message: "Unable to fetch order history."
        });
    }
});

app.get("/cart", ensureAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, "public", "cart.html"));
});

app.get("/checkout", ensureAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, "public", "checkout.html"));
});

app.use(express.static("public", {
    index: false,
    setHeaders: (res, path) => {
        if (path.endsWith("cart.html") ||
            path.endsWith("checkout.html")) {
            res.setHeader("Cache-Control", "no-store");
        }
    }
}));


// Make logged-in user information available in all EJS pages
app.use((req, res, next) => {
    res.locals.currentUser = req.user || null;
    next();
});

const db = new pg.Client({
  user: process.env.PG_USER,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT,
  ssl: process.env.NODE_ENV === "production"
    ? { rejectUnauthorized: false }
    : false,
});

db.connect();
// PostgreSQL connection pool for order transactions
const orderPool = new pg.Pool({
  user: process.env.PG_USER,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT,
  ssl: process.env.NODE_ENV === "production"
    ? { rejectUnauthorized: false }
    : false,
}); 
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "webpage.html"));
});
app.get("/login-register", (req, res) => {
    res.render("home");
});

app.get("/webpage.html", (req, res) => {
    res.sendFile(path.join(__dirname, "webpage.html"));
});

app.get("/menu.html", (req, res) => {
  res.sendFile(__dirname + "/menu.html");
});

app.get("/login", (req, res) => {
  res.render("login.ejs");
});

app.get("/register", (req, res) => {
  res.render("register.ejs");
});

app.post("/logout", (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }

        req.session.destroy((err) => {
            if (err) {
                return next(err);
            }

            res.clearCookie("connect.sid");
            res.redirect("/");
        });
    });
});
app.get("/project", async (req, res) => {
  if (req.isAuthenticated()) {
    try{

const result = await db.query("SELECT secret FROM users WHERE email = $1", [req.user.email]);
const secret = result.rows[0].secret;
if (secret !== null && secret !== undefined && secret !== "") {
  res.sendFile(__dirname + "/webpage.html");
} else {
  res.render("submit.ejs"); // better UX: ask user to submit secret
}
    }catch(err){
      console.log(err);
    }

 } else {
    res.redirect("/login");
  }
});
app.get("/submit", (req, res) => {
  if(req.isAuthenticated()){
    res.render("submit.ejs");
  }else{
    res.redirect("/login");
  }
})
app.get(
  "/auth/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
  })
);
app.get(
  "/auth/google/secrets",
  passport.authenticate("google", {
    successRedirect: "/project",
    failureRedirect: "/login",
  })
);

app.post(
  "/login",
  passport.authenticate("local", {
    successRedirect: "/project",
    failureRedirect: "/login",
  })
);
app.post("/register", async (req, res) => {
  const email = req.body.username;
  const password = req.body.password;

  try {
    const checkResult = await db.query("SELECT * FROM users WHERE email = $1", [
      email,
    ]);

    if (checkResult.rows.length > 0) {
      res.redirect("/login");
    } else {
      bcrypt.hash(password, saltRounds, async (err, hash) => {
        if (err) {
          console.error("Error hashing password:", err);
        } else {
          const result = await db.query(
            "INSERT INTO users (email, password) VALUES ($1, $2) RETURNING *",
            [email, hash]
          );
          const user = result.rows[0];
          req.login(user, (err) => {
  if (err) return next(err);
  req.session.save(() => {
    res.redirect("/project");
  });
});
        }
      });
    }
  } catch (err) {
    console.log(err);
  }
});
app.post("/submit", async (req, res) => {
  const secret = req.body.secret;
  console.log(req.user);
  try{
    await db.query("UPDATE users SET secret = $1 WHERE email = $2", [secret, req.user.email]);
res.redirect("/project");
  }catch(err){
console.log(err);
  }
})
passport.use(
  "local",
  new Strategy(async function verify(username, password, cb) {
    try {
      const result = await db.query("SELECT * FROM users WHERE email = $1 ", [
        username,
      ]);
      if (result.rows.length > 0) {
 const user = result.rows[0];
        const storedHashedPassword = user.password;
        bcrypt.compare(password, storedHashedPassword, (err, valid) => {
          if (err) {
            console.error("Error comparing passwords:", err);
            return cb(err);
          } else {
            if (valid) {
              return cb(null, user);
            } else {
              return cb(null, false);
            }
          }
        });
      } else {
        return cb("User not found");
      }
    } catch (err) {
      console.log(err);
 }
  })
);

passport.use(
  "google",
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL:
  process.env.GOOGLE_CALLBACK_URL ||
  "http://localhost:3000/auth/google/secrets",
      userProfileURL: "https://www.googleapis.com/oauth2/v3/userinfo",
    },
 async (accessToken, refreshToken, profile, cb) => {
      try {
        console.log(profile);
        const result = await db.query("SELECT * FROM users WHERE email = $1", [
          profile.email,
        ]);
        if (result.rows.length === 0) {
 const newUser = await db.query(
            "INSERT INTO users (email, password) VALUES ($1, $2) RETURNING *",
            [profile.email, "google"]
          );
          return cb(null, newUser.rows[0]);
        } else { 
          return cb(null, result.rows[0]);
        }
      } catch (err) {
        return cb(err);
              }
            }
          )
        );
        passport.serializeUser((user, cb) => {
          cb(null, user);
        });
        
        passport.deserializeUser((user, cb) => {
          cb(null, user);
        });


// page 1
app.get("/vegan-menu", (req, res) => {
  res.sendFile(__dirname + "/menu.html");
});
// order page
app.get("/order", (req, res) => {
  res.sendFile(__dirname + "/order.html");
});

// receipe page 
app.get("/receipe", async (req, res) => {
  try {
    const response = await axios.get(`${API_URL}/receipes`);
    console.log(response);
    res.render("receipe.ejs", { receipes: response.data });
  } catch (error) {
  console.log(error);
  res.status(500).json({ message: "Error fetching receipes" });

  }
});

app.get("/new", (req, res) => {
  res.render("modify.ejs", { heading: "New receipe", submit: "Create receipe" });
});

app.get("/edit/:id", async (req, res) => {
  try {
    const response = await axios.get(`${API_URL}/receipes/${req.params.id}`);
    console.log(response.data);
    res.render("modify.ejs", {
      heading: "Edit receipe",
      submit: "Update receipe",
      post: response.data,
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching receipe" });
  }
});

// Create a new post
app.post("/api/receipes", async (req, res) => {
  try {
    const response = await axios.post(`${API_URL}/receipes`, req.body);
    console.log(response.data);
    res.redirect("/receipe");
  } catch (error) {
    res.status(500).json({ message: "Error creating post" });
  }
});

// Partially update a post
app.post("/api/receipes/:id", async (req, res) => {
  console.log("called");
  try {
    const response = await axios.patch(
      `${API_URL}/receipes/${req.params.id}`,
      req.body
    );
    console.log(response.data);
    res.redirect("/receipe");
  } catch (error) {
    res.status(500).json({ message: "Error updating post" });
  }
});

// Delete a post
app.get("/api/receipes/delete/:id", async (req, res) => {
  try {
    await axios.delete(`${API_URL}/receipes/${req.params.id}`);
    res.redirect("/receipe");
  } catch (error) {
    res.status(500).json({ message: "Error deleting post" });
  }
});
app.get("/home", async (req, res) => {
  res.sendFile(__dirname + "/webpage.html");

});

// route to show page
app.get("/location", (req, res) => {
  res.render("location.ejs");
});

// receive location
app.post("/location", (req, res) => {
  const { lat, lon } = req.body;
  console.log("User location:", lat, lon);

  res.json({ message: "Location received successfully" });
});

// GET all bakery products
app.get("/api/products", async (req, res) => {
  try {
    const result = await db.query(
      "SELECT * FROM items ORDER BY id"
    );

    res.status(200).json(result.rows);
  } catch (error) {
  console.error("Database error:", error);

  res.status(500).json({
    message: "Internal server error"
  });
}
});
// GET product by ID
app.get("/api/products/:id", async (req, res) => {
  const { id } = req.params;

// Validate product ID
if (!/^[1-9]\d*$/.test(id)) {
  return res.status(400).json({
    message: "Invalid product ID"
  });
}
  try {
    const result = await db.query(
      "SELECT * FROM items WHERE id = $1",
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.status(200).json(result.rows[0]);

  } catch (error) {
  console.error("Database error:", error);

  res.status(500).json({
    message: "Internal server error"
  });
}
});
// POST - Add a new bakery product
app.post("/api/products", async (req, res) => {
  const {
    name,
    price,
    category,
    rating,
    is_veg,
    delivery_time,
    total_orders,
    image_url
  } = req.body;

  if (
  typeof name !== "string" ||
  !name.trim() ||
  typeof category !== "string" ||
  !category.trim() ||
  price === undefined ||
  price === null ||
  price === "" ||
  !Number.isFinite(Number(price)) ||
  Number(price) <= 0
) {
  return res.status(400).json({
    message: "Valid name, category and positive price are required"
  });
}

if (
  rating === undefined ||
  !Number.isFinite(Number(rating)) ||
  Number(rating) < 0 ||
  Number(rating) > 5
) {
  return res.status(400).json({
    message: "Rating must be between 0 and 5"
  });
}

if (typeof is_veg !== "boolean") {
  return res.status(400).json({
    message: "is_veg must be true or false"
  });
}

if (
  !Number.isInteger(Number(delivery_time)) ||
  Number(delivery_time) <= 0 ||
  !Number.isInteger(Number(total_orders)) ||
  Number(total_orders) < 0
) {
  return res.status(400).json({
    message: "Invalid delivery time or total orders"
  });
}

  try {
    const result = await db.query(
      `INSERT INTO items
      (name, price, category, rating, is_veg,
       delivery_time, total_orders, image_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        name,
        price,
        category,
        rating,
        is_veg,
        delivery_time,
        total_orders,
        image_url
      ]
    );

    res.status(201).json({
      message: "Product added successfully",
      product: result.rows[0]
    });

  }catch (error) {
  console.error("Database error:", error);

  res.status(500).json({
    message: "Internal server error"
  });
}
});
app.patch("/api/products/:id", async (req, res) => {
  const { id } = req.params;
 
// Validate product ID
if (!/^[1-9]\d*$/.test(id)) {
  return res.status(400).json({
    message: "Invalid product ID"
  });
}

 if (Object.keys(req.body).length === 0) {
    return res.status(400).json({
      message: "At least one field is required"
    });
  }

  const {
    name,
    price,
    category,
    rating,
    is_veg,
    delivery_time,
    total_orders,
    image_url
  } = req.body;

  try {
    const result = await db.query(
      `UPDATE items
       SET
         name = COALESCE($1, name),
         price = COALESCE($2, price),
         category = COALESCE($3, category),
         rating = COALESCE($4, rating),
         is_veg = COALESCE($5, is_veg),
         delivery_time = COALESCE($6, delivery_time),
         total_orders = COALESCE($7, total_orders),
         image_url = COALESCE($8, image_url)
       WHERE id = $9
       RETURNING *`,
      [
        name,
        price,
        category,
        rating,
        is_veg,
        delivery_time,
        total_orders,
        image_url,
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.status(200).json({
      message: "Product updated successfully",
      product: result.rows[0]
    });

  } catch (error) {
  console.error("Database error:", error);

  res.status(500).json({
    message: "Internal server error"
  });
}
});
app.delete("/api/products/:id", async (req, res) => {
  const { id } = req.params;


// Validate product ID
if (!/^[1-9]\d*$/.test(id)) {
  return res.status(400).json({
    message: "Invalid product ID"
  });
}
  try {
    const result = await db.query(
      "DELETE FROM items WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.status(200).json({
      message: "Product deleted successfully",
      product: result.rows[0]
    });

  } catch (error) {
  console.error("Database error:", error);

  res.status(500).json({
    message: "Internal server error"
  });
}
});
// ADD PRODUCT TO CART
app.post("/api/cart", async (req, res) => {
 

  if (!req.isAuthenticated()) {
    return res.status(401).json({
      message: "Please login to add products to cart"
    });
  }

  const userId = req.user.id;
  const { itemId } = req.body;

  // Validate product ID
  if (!Number.isInteger(Number(itemId)) || Number(itemId) <= 0) {
    return res.status(400).json({
      message: "Invalid product ID"
    });
  }

  try {
    // Check whether product exists
    const product = await db.query(
      "SELECT id FROM items WHERE id = $1",
      [itemId]
    );

    if (product.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    // Add product or increase its quantity
    const result = await db.query(
      `INSERT INTO cart_items (user_id, item_id, quantity)
       VALUES ($1, $2, 1)
       ON CONFLICT (user_id, item_id)
       DO UPDATE SET quantity = cart_items.quantity + 1
       RETURNING *`,
      [userId, itemId]
    );

    res.status(200).json({
      message: "Product added to cart successfully",
      cartItem: result.rows[0]
    });

  } catch (error) {
    console.error("Add to cart error:", error);
    res.status(500).json({
      message: "Unable to add product to cart"
    });
  }
});
// GET CART ITEMS
app.get("/api/cart", async (req, res) => {

  // Check authentication
  if (!req.isAuthenticated()) {
    return res.status(401).json({
      message: "Please login to view your cart"
    });
  }

  const userId = req.user.id;

  try {
    const result = await db.query(
      `SELECT 
          cart_items.id AS cart_id,
          cart_items.item_id,
          cart_items.quantity,
          items.name,
          items.price,
          items.image_url,
          items.description
       FROM cart_items
       JOIN items
       ON cart_items.item_id = items.id
       WHERE cart_items.user_id = $1
       ORDER BY cart_items.id DESC`,
      [userId]
    );

    res.status(200).json({
      message: "Cart fetched successfully",
      cartItems: result.rows
    });

  } catch (error) {
    console.error("Get cart error:", error);

    res.status(500).json({
      message: "Unable to fetch cart"
    });
  }
}


);
// UPDATE CART ITEM QUANTITY
app.patch("/api/cart/:itemId", async (req, res) => {

    if (!req.isAuthenticated()) {
        return res.status(401).json({
            message: "Please login first"
        });
    }

    const userId = req.user.id;
    const itemId = Number(req.params.itemId);
    const { quantity } = req.body;

    if (!Number.isInteger(itemId) || itemId <= 0 ||
        !Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({
            message: "Invalid product ID or quantity"
        });
    }

    try {
        const result = await db.query(
            `UPDATE cart_items
             SET quantity = $1
             WHERE user_id = $2 AND item_id = $3
             RETURNING *`,
            [quantity, userId, itemId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Cart item not found"
            });
        }

        res.status(200).json({
            message: "Cart quantity updated successfully",
            cartItem: result.rows[0]
        });

    } catch (error) {
        console.error("Update cart error:", error);

        res.status(500).json({
            message: "Unable to update cart quantity"
        });
    }
});
// REMOVE PRODUCT FROM CART
app.delete("/api/cart/:itemId", async (req, res) => {

    if (!req.isAuthenticated()) {
        return res.status(401).json({
            message: "Please login first"
        });
    }

    const userId = req.user.id;
    const itemId = Number(req.params.itemId);

    if (!Number.isInteger(itemId) || itemId <= 0) {
        return res.status(400).json({
            message: "Invalid product ID"
        });
    }

    try {
        const result = await db.query(
            `DELETE FROM cart_items
             WHERE user_id = $1 AND item_id = $2
             RETURNING *`,
            [userId, itemId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Cart item not found"
            });
        }

        res.status(200).json({
            message: "Product removed from cart successfully"
        });

    } catch (error) {
        console.error("Remove cart error:", error);

        res.status(500).json({
            message: "Unable to remove product from cart"
        });
    }
});

// PLACE ORDER
app.post("/api/orders", async (req, res) => {

    // Check authentication
    if (!req.isAuthenticated()) {
        return res.status(401).json({
            message: "Please login to place an order"
        });
    }

    const userId = req.user.id;

    const {
        customerName,
        customerPhone,
        customerEmail,
        deliveryAddress,
        city,
        pincode
    } = req.body;

    // Validate customer details
    if (
        typeof customerName !== "string" ||
        customerName.trim().length < 3 ||
        typeof customerPhone !== "string" ||
        !/^[0-9]{10}$/.test(customerPhone) ||
        typeof customerEmail !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
        typeof deliveryAddress !== "string" ||
        deliveryAddress.trim().length < 10 ||
        typeof city !== "string" ||
        city.trim().length < 2 ||
        typeof pincode !== "string" ||
        !/^[0-9]{6}$/.test(pincode)
    ) {
        return res.status(400).json({
            message: "Invalid customer or delivery details"
        });
    }

    let client;

    try {

        // Get a dedicated database connection
        client = await orderPool.connect();

        // Start transaction
        await client.query("BEGIN");

        // Fetch cart products and lock product rows
        const cartResult = await client.query(
            `SELECT
                cart_items.item_id,
                cart_items.quantity,
                items.name,
                items.price,
                items.stock,
                items.is_available
             FROM cart_items
             JOIN items ON cart_items.item_id = items.id
             WHERE cart_items.user_id = $1
             FOR UPDATE OF items`,
            [userId]
        );

        const cartItems = cartResult.rows;

        if (cartItems.length === 0) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Your cart is empty"
            });
        }

        // Check product availability and stock
        for (const item of cartItems) {

            if (
                item.is_available !== true ||
                item.stock < item.quantity
            ) {
                throw new Error(
                    `${item.name} is unavailable or has insufficient stock`
                );
            }
        }

        // Calculate total amount using database prices
        let totalAmount = 0;

        for (const item of cartItems) {
            totalAmount +=
                Number(item.price) * Number(item.quantity);
        }

        // Insert order
        const orderResult = await client.query(
            `INSERT INTO orders
            (
                user_id,
                total_amount,
                customer_name,
                customer_phone,
                customer_email,
                delivery_address,
                city,
                pincode
            )
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
            RETURNING id`,
            [
                userId,
                totalAmount,
                customerName.trim(),
                customerPhone,
                customerEmail.trim(),
                deliveryAddress.trim(),
                city.trim(),
                pincode
            ]
        );

        const orderId = orderResult.rows[0].id;

        // Insert individual order products
        for (const item of cartItems) {

            await client.query(
                `INSERT INTO order_items
                (order_id, item_id, quantity, price)
                VALUES ($1,$2,$3,$4)`,
                [
                    orderId,
                    item.item_id,
                    item.quantity,
                    item.price
                ]
            );

            // Reduce product stock
            await client.query(
                `UPDATE items
                 SET stock = stock - $1
                 WHERE id = $2`,
                [item.quantity, item.item_id]
            );
        }

        // Clear customer's cart
        await client.query(
            "DELETE FROM cart_items WHERE user_id = $1",
            [userId]
        );

        // Commit transaction
        await client.query("COMMIT");

        res.status(201).json({
            message: "Order placed successfully!",
            orderId: orderId,
            totalAmount: totalAmount
        });

    } catch (error) {

        if (client) {
            await client.query("ROLLBACK");
        }

        console.error("Place order error:", error);

        res.status(500).json({
            message: error.message.includes("unavailable") ||
                     error.message.includes("insufficient stock")
                ? error.message
                : "Unable to place order. Please try again."
        });

    } finally {

        if (client) {
            client.release();
        }
    }
});
app.get("/my-orders", ensureAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, "public", "my-orders.html"));
});

app.listen(port, () => {
  console.log(`Backend server is running on http://localhost:${port}`);
});
