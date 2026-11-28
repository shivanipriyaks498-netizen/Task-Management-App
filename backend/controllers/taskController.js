
import Task from "../models/Task.js";
import Activity from "../models/Activity.js";

// CREATE TASK
export const createTask = async (req, res) => {
  try {
    const { title, description, status, priority, dueDate } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Task title is required.",
      });
    }

    const task = await Task.create({
      title,
      description,
      status,
      priority,
      dueDate: dueDate || null,
      user: req.user._id,
    });

    // Record activity
    await Activity.create({
      user: req.user._id,
      task: task._id,
      action: "Task Created",
      description: `Created task: ${task.title}`,
    });

    res.status(201).json({
      success: true,
      message: "Task created successfully!",
      task,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ALL TASKS
export const getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// UPDATE TASK
export const updateTask = async (req, res) => {
  try {
    const previousTask = await Task.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!previousTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id,
      },
      req.body,
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    // Check whether the task status changed
    const statusChanged =
      previousTask.status !== task.status;

    // Record activity
    await Activity.create({
      user: req.user._id,
      task: task._id,
      action: statusChanged
        ? "Status Changed"
        : "Task Updated",
      description: statusChanged
        ? `Changed "${task.title}" status from ${previousTask.status} to ${task.status}`
        : `Updated task: ${task.title}`,
    });

    res.status(200).json({
      success: true,
      message: "Task updated successfully!",
      task,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE TASK
export const deleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    // Record activity after deleting the task
    await Activity.create({
      user: req.user._id,
      task: null,
      action: "Task Deleted",
      description: `Deleted task: ${task.title}`,
    });

    res.status(200).json({
      success: true,
      message: "Task deleted successfully!",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
