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

import { fileURLToPath } from "url";
import axios from "axios";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const port = 3000;
const API_URL = "http://localhost:4000";
const saltRounds = 10;

env.config(); 

app.use(express.urlencoded({ extended: true }));
const PgSession = pgSession(session);

app.use(
  session({
    store: new PgSession({
      conString: `postgresql://${process.env.PG_USER}:${process.env.PG_PASSWORD}@${process.env.PG_HOST}:${process.env.PG_PORT}/${process.env.PG_DATABASE}`,
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
      httpOnly: true,
    },
  })
);
app.use(express.static("public"));


app.use(bodyParser.json());
app.set("view engine", "ejs");
app.use(passport.initialize());
app.use(passport.session());

const db = new pg.Client({
  user: process.env.PG_USER,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT,
});
db.connect();

app.get("/", (req, res) => {
  res.render("home.ejs");
});

app.get("/login", (req, res) => {
  res.render("login.ejs");
});

app.get("/register", (req, res) => {
  res.render("register.ejs");
});

app.get("/logout", (req, res, next) => {
  req.logout(function (err) {
    if (err) {
      return next(err);
    }
    res.redirect("/");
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
      callbackURL: "http://localhost:3000/auth/google/secrets",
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

app.listen(port, () => {
  console.log(`Backend server is running on http://localhost:${port}`);
});
