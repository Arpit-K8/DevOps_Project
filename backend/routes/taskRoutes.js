const express = require("express");
const {
  listTasks,
  createTask,
  updateTask,
  updateStatus,
  deleteTask,
  getSummary,
} = require("../controllers/taskController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/summary", getSummary);
router.get("/", listTasks);
router.post("/", createTask);
router.put("/:id", updateTask);
router.patch("/:id/status", updateStatus);
router.delete("/:id", deleteTask);

module.exports = router;