const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const app = express();
app.use(cors());
app.use(express.json());

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

const Item = mongoose.model("Item", { name: String });

app.get("/api/items", async (req, res) => {
  const { q } = req.query;
  const filter = q
    ? { name: { $regex: q, $options: "i" } }
    : {};

  const items = await Item.find(filter);
  res.json(items);
});

app.post("/api/items", async (req, res) => {
  const newItem = new Item({ name: req.body.name });
  await newItem.save();
  res.json(newItem);
});

app.delete("/api/items/:id", async (req, res) => {
  await Item.findByIdAndDelete(req.params.id);
  res.json({ message: "Item deleted" });
});

app.listen(5000, () => console.log("Server running on port 5000"));
