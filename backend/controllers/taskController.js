const Task = require("../models/Task");

const priorityOrder = {
  high: 0,
  medium: 1,
  low: 2,
};

function buildSort(sortBy = "updatedAt", sortOrder = "desc") {
  if (sortBy === "priority") {
    return null;
  }

  return { [sortBy]: sortOrder === "asc" ? 1 : -1 };
}

function sortTasks(tasks, sortBy = "updatedAt", sortOrder = "desc") {
  if (sortBy === "priority") {
    return [...tasks].sort((left, right) => {
      const leftScore = priorityOrder[left.priority] ?? 1;
      const rightScore = priorityOrder[right.priority] ?? 1;
      return sortOrder === "asc" ? leftScore - rightScore : rightScore - leftScore;
    });
  }

  const direction = sortOrder === "asc" ? 1 : -1;
  return [...tasks].sort((left, right) => {
    const leftValue = new Date(left[sortBy] || left.updatedAt).getTime();
    const rightValue = new Date(right[sortBy] || right.updatedAt).getTime();
    return (leftValue - rightValue) * direction;
  });
}

async function listTasks(req, res) {
  const { search = "", status, priority, category, sortBy = "updatedAt", sortOrder = "desc" } = req.query;

  const filter = { owner: req.user._id };

  if (status) {
    filter.status = status;
  }

  if (priority) {
    filter.priority = priority;
  }

  if (category) {
    filter.category = category;
  }

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
      { category: { $regex: search, $options: "i" } },
    ];
  }

  const query = Task.find(filter);
  const sortOptions = buildSort(sortBy, sortOrder);

  if (sortOptions) {
    query.sort(sortOptions);
  }

  const tasks = await query.lean();
  res.json(sortBy === "priority" ? sortTasks(tasks, sortBy, sortOrder) : tasks);
}

async function createTask(req, res) {
  const { title, description = "", status = "todo", priority = "medium", dueDate = null, category = "general" } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ message: "Task title is required" });
  }

  const safeDescription = typeof description === "string" ? description.trim() : "";
  const safeCategory = typeof category === "string" ? category.trim() : "general";

  const task = await Task.create({
    title: title.trim(),
    description: safeDescription,
    status,
    priority,
    dueDate: dueDate || null,
    category: safeCategory || "general",
    owner: req.user._id,
    completedAt: status === "done" ? new Date() : null,
  });

  res.status(201).json(task);
}

async function updateTask(req, res) {
  const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });

  if (!task) {
    return res.status(404).json({ message: "Task not found" });
  }

  const { title, description, status, priority, dueDate, category } = req.body;

  if (typeof title === "string" && title.trim()) task.title = title.trim();
  if (typeof description === "string") task.description = description.trim();
  if (typeof status === "string") {
    task.status = status;
    task.completedAt = status === "done" ? task.completedAt || new Date() : null;
  }
  if (typeof priority === "string") task.priority = priority;
  if (typeof category === "string" && category.trim()) task.category = category.trim();
  if (dueDate !== undefined) task.dueDate = dueDate || null;

  const savedTask = await task.save();
  res.json(savedTask);
}

async function updateStatus(req, res) {
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ message: "Status is required" });
  }

  const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });
  if (!task) {
    return res.status(404).json({ message: "Task not found" });
  }

  task.status = status;
  task.completedAt = status === "done" ? new Date() : null;
  const savedTask = await task.save();
  res.json(savedTask);
}

async function deleteTask(req, res) {
  const deletedTask = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id });

  if (!deletedTask) {
    return res.status(404).json({ message: "Task not found" });
  }

  res.json({ message: "Task deleted" });
}

async function getSummary(req, res) {
  const tasks = await Task.find({ owner: req.user._id }).lean();
  const now = new Date();

  const summary = tasks.reduce(
    (accumulator, task) => {
      accumulator.total += 1;
      accumulator.byStatus[task.status] = (accumulator.byStatus[task.status] || 0) + 1;
      accumulator.byPriority[task.priority] = (accumulator.byPriority[task.priority] || 0) + 1;

      if (task.status === "done") {
        accumulator.completed += 1;
      }

      if (task.dueDate && task.status !== "done" && new Date(task.dueDate) < now) {
        accumulator.overdue += 1;
      }

      return accumulator;
    },
    { total: 0, completed: 0, overdue: 0, byStatus: {}, byPriority: {} },
  );

  res.json(summary);
}

module.exports = { listTasks, createTask, updateTask, updateStatus, deleteTask, getSummary };