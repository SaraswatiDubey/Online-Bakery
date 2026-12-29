import express from "express";
import bodyParser from "body-parser";
import dotenv from "dotenv";
 
dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

// In-memory data store
let receipes = [
  {
    id: 1,
    title: "fruit cake ",
    content:
      "Preheat oven to 180°C. Grease a cake tin. Mix flour, baking powder, and baking soda. In another bowl, whisk sugar + oil/butter, then add milk and vanilla, Combine wet and dry ingredients. Fold in dried fruits and nuts. Pour into tin and bake 35–45 minutes. Check with a toothpick—if clean, its done. Cool and serve.",
    author: "ravindra",
    date: "2023-08-01T10:00:00Z"
  },
  {
    id: 2,
    title: "kalakand icecream ",
    content:
      "Rasmalai cake is a fusion dessert inspired by Ras malai and soft sponge cake, combining creamy, milky flavors with a light texture. To make it, first prepare a simple vanilla sponge by whisking eggs and sugar until fluffy, then gently folding in flour and baking powder, and baking it at 180°C until golden. Once cooled, slice the cake into layers and soak them generously with chilled rasmalai milk (the flavored milk from rasmalai, often infused with cardamom and saffron). For the filling and frosting, whip fresh cream with a little sugar and mix in small pieces of rasmalai. Assemble the cake by layering sponge, whipped cream, and rasmalai pieces, repeating the layers. Finally, frost the entire cake with the cream, garnish with chopped pistachios, saffron strands, and extra rasmalai pieces, and chill for a few hours before serving so the flavors blend beautifully.",
    author: "kali dubey",
    date: "2023-08-05T14:30:00Z",
  },
  {
    id: 3,
    title: "rasmalai cake ",
    content:
      "Kalakand cake is a rich fusion dessert made by combining soft sponge cake with creamy kalakand flavors. To prepare it, first bake a simple vanilla sponge cake and let it cool completely. For the kalakand layer, cook crumbled paneer with condensed milk and a little cardamom until thick and grainy. Slice the sponge into layers and lightly soak it with milk flavored with saffron if desired. Spread whipped cream or a thin layer of frosting over the cake, then add a layer of prepared kalakand. Repeat the layers, then cover the cake with whipped cream frosting. Decorate the top with more kalakand crumbs, chopped pistachios, almonds, and saffron strands. Chill the cake for a few hours before serving so the flavors set well, giving you a delicious fusion of cake and traditional Indian sweet.",
    author: "nidhi dubey" , 
    date: "2023-08-10T09:15:00Z",
  },
];

let lastId = 3;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// GET all posts
app.get("/receipes", (req, res) => {
  console.log(receipes);
  res.json(receipes);
});

// GET a specific post by id
app.get("/receipes/:id", (req, res) => {
  const post = receipes.find((p) => p.id === parseInt(req.params.id));
  if (!post) return res.status(404).json({ message: "Post not found" });
  res.json(post);
});

// POST a new post
app.post("/receipes", (req, res) => {
  const newId = lastId += 1;
  const post = {
    id: newId,
    title: req.body.title,
    content: req.body.content,
    author: req.body.author,
    date: new Date(),
  };
  lastId = newId;
  receipes.push(post);
  res.status(201).json(post);
});

// PATCH a post when you just want to update one parameter
app.patch("/receipes/:id", (req, res) => {
  const post = receipes.find((p) => p.id === parseInt(req.params.id));
  if (!post) return res.status(404).json({ message: "Post not found" });

  if (req.body.title) post.title = req.body.title;
  if (req.body.content) post.content = req.body.content;
  if (req.body.author) post.author = req.body.author;

  res.json(post);
});

// DELETE a specific post by providing the post id
app.delete("/receipes/:id", (req, res) => {
  const index = receipes.findIndex((p) => p.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ message: "Post not found" });

  receipes.splice(index, 1);
  res.json({ message: "Post deleted" });
});

app.listen(port, () => {
  console.log(`API is running at http://localhost:${port}`);
});
