import express from "express";
import { Todo } from "../models/Todo.js";

const router = express.Router();

// GET /api/todos → get all todos sorted by createdAt desc
router.get("/", async (req, res, next) => {
  try {
    const todos = await Todo.find({}).sort({ createdAt: -1 });
    res.json(todos);
  } catch (err) {
    next(err);
  }
});

// POST /api/todos → create new todo
router.post("/", async (req, res, next) => {
  try {
    const { title } = req.body;
    if (!title || typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ message: "Title is required" });
    }
    const todo = await Todo.create({ title: title.trim() });
    res.status(201).json(todo);
  } catch (err) {
    next(err);
  }
});

// PUT /api/todos/:id → update todo
router.put("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, completed } = req.body;

    const update = {};
    if (typeof title === "string") {
      if (!title.trim()) {
        return res.status(400).json({ message: "Title cannot be empty" });
      }
      update.title = title.trim();
    }
    if (typeof completed === "boolean") {
      update.completed = completed;
    }

    const todo = await Todo.findByIdAndUpdate(id, update, { new: true });
    if (!todo) {
      return res.status(404).json({ message: "Todo not found" });
    }
    res.json(todo);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/todos/:id → delete todo
router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const todo = await Todo.findByIdAndDelete(id);
    if (!todo) {
      return res.status(404).json({ message: "Todo not found" });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
