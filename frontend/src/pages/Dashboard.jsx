
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Pencil,
  Trash2,
  Bell,
  AlertTriangle,
  Clock,
  CheckCircle,
  Eye,
  Download,
  RotateCcw,
} from "lucide-react";

import api from "../services/api";
import {
  enableNotifications,
  sendTestNotification,
  disableNotifications,
} from "../services/notificationService";

import AddTask from "../components/AddTask";
import EditTask from "../components/EditTask";
import TaskDetails from "../components/TaskDetails";
import TaskAnalytics from "../components/TaskAnalytics";
import TaskCalendar from "../components/TaskCalendar";
import ActivityHistory from "../components/ActivityHistory";
import exportTasksToCSV from "../utils/exportTasks";

function Dashboard() {
  const navigate = useNavigate();

  const addTaskFormRef = useRef(null);
  const editTaskFormRef = useRef(null);

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showAddTask, setShowAddTask] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [viewingTask, setViewingTask] = useState(null);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  const [notificationPermission, setNotificationPermission] = useState(
    () =>
      "Notification" in window
        ? Notification.permission
        : "unsupported"
  );

  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState("");
  const [pushMessageType, setPushMessageType] = useState("");

  // User information
  const [user] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  });

  // Show notification message
  const showPushMessage = (message, type = "success") => {
    setPushMessage(message);
    setPushMessageType(type);
  };

  // Check browser permission and existing subscription
  useEffect(() => {
    let mounted = true;

    const checkSubscription = async () => {
      try {
        if (
          !("Notification" in window) ||
          !("serviceWorker" in navigator) ||
          !("PushManager" in window)
        ) {
          if (mounted) {
            setNotificationPermission("unsupported");
          }
          return;
        }

        setNotificationPermission(Notification.permission);

        const registration = await navigator.serviceWorker.ready;
        const subscription =
          await registration.pushManager.getSubscription();

        if (!subscription) {
          if (mounted) setPushEnabled(false);
          return;
        }

        // Re-register this device with the currently logged-in account.
        // This also repairs subscriptions that were never saved in MongoDB.
        await api.post(
          "/notifications/subscribe",
          subscription.toJSON()
        );

        if (mounted) {
          setPushEnabled(true);
        }
      } catch (error) {
        console.error("Subscription verification failed:", error);

        if (mounted) {
          setPushEnabled(false);
        }
      }
    };

    checkSubscription();

    return () => {
      mounted = false;
    };
  }, []);

  // Enable notifications
  const handleEnableNotifications = async () => {
    setPushBusy(true);
    setPushMessage("");

    try {
      const message = await enableNotifications();

      setNotificationPermission(Notification.permission);
      setPushEnabled(true);

      showPushMessage(message);
    } catch (error) {
      console.error("Enable notification error:", error);

      showPushMessage(
        error.response?.data?.message ||
          error.message ||
          "Could not enable notifications.",
        "error"
      );
    } finally {
      setPushBusy(false);
    }
  };

  // Send test notification
  const handleTestNotification = async () => {
    setPushBusy(true);
    setPushMessage("");

    try {
      const message = await sendTestNotification();
      showPushMessage(message);
    } catch (error) {
      console.error("Test notification error:", error);

      showPushMessage(
        error.response?.data?.message ||
          error.message ||
          "Test notification failed.",
        "error"
      );
    } finally {
      setPushBusy(false);
    }
  };

  // Disable notifications
  const handleDisableNotifications = async () => {
    setPushBusy(true);
    setPushMessage("");

    try {
      const message = await disableNotifications();

      setPushEnabled(false);
      showPushMessage(message);
    } catch (error) {
      console.error("Disable notification error:", error);

      showPushMessage(
        error.response?.data?.message ||
          error.message ||
          "Could not disable notifications.",
        "error"
      );
    } finally {
      setPushBusy(false);
    }
  };

  // Fetch tasks
  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const response = await api.get("/tasks");
        setTasks(response.data.tasks || []);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load tasks."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, []);

  // Scroll to Add Task form
  useEffect(() => {
    if (showAddTask && addTaskFormRef.current) {
      addTaskFormRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [showAddTask]);

  // Scroll to Edit Task form
  useEffect(() => {
    if (editingTask && editTaskFormRef.current) {
      editTaskFormRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [editingTask]);

  // Statistics
  const totalTasks = tasks.length;

  const pending = tasks.filter(
    (task) => task.status === "Pending"
  ).length;

  const inProgress = tasks.filter(
    (task) => task.status === "In Progress"
  ).length;

  const completed = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const completionPercentage =
    totalTasks === 0
      ? 0
      : Math.round((completed / totalTasks) * 100);

  // Overdue check
  const isOverdue = (dueDate, status) => {
    if (!dueDate || status === "Completed") return false;

    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);

    return due < currentDate;
  };

  // Search and filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [dueDateFilter, setDueDateFilter] = useState("All");
  const [sortOption, setSortOption] = useState("newest");

  const filteredTasks = tasks.filter((task) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      (task.title || "").toLowerCase().includes(search) ||
      (task.description || "").toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "All" || task.status === statusFilter;

    const matchesPriority =
      priorityFilter === "All" ||
      task.priority === priorityFilter;

    let matchesDueDate = true;

    if (dueDateFilter !== "All") {
      if (dueDateFilter === "No Date") {
        matchesDueDate = !task.dueDate;
      } else if (!task.dueDate) {
        matchesDueDate = false;
      } else {
        const dueDate = new Date(task.dueDate);
        dueDate.setHours(0, 0, 0, 0);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);

        if (dueDateFilter === "Overdue") {
          matchesDueDate =
            task.status !== "Completed" && dueDate < today;
        }

        if (dueDateFilter === "Today") {
          matchesDueDate =
            dueDate.getTime() === today.getTime();
        }

        if (dueDateFilter === "Tomorrow") {
          matchesDueDate =
            dueDate.getTime() === tomorrow.getTime();
        }

        if (dueDateFilter === "Next 7 Days") {
          matchesDueDate =
            dueDate >= today && dueDate <= nextWeek;
        }
      }
    }

    return (
      matchesSearch &&
      matchesStatus &&
      matchesPriority &&
      matchesDueDate
    );
  });

  // Sorting
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (sortOption === "oldest") {
      return new Date(a.createdAt) - new Date(b.createdAt);
    }

    if (sortOption === "dueDate") {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    }

    if (sortOption === "priority") {
      const priorityOrder = {
        High: 3,
        Medium: 2,
        Low: 1,
      };

      return (
        (priorityOrder[b.priority] || 0) -
        (priorityOrder[a.priority] || 0)
      );
    }

    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  // Clear filters
  const handleClearFilters = () => {
    setSearchTerm("");
    setStatusFilter("All");
    setPriorityFilter("All");
    setDueDateFilter("All");
    setSortOption("newest");
  };

  const hasActiveFilters =
    searchTerm !== "" ||
    statusFilter !== "All" ||
    priorityFilter !== "All" ||
    dueDateFilter !== "All" ||
    sortOption !== "newest";

  const currentTasks = sortedTasks;

  // Dashboard dates
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  nextWeek.setHours(23, 59, 59, 999);

  const upcomingTasks = tasks
    .filter((task) => {
      if (!task.dueDate || task.status === "Completed") {
        return false;
      }

      const dueDate = new Date(task.dueDate);
      return dueDate >= today && dueDate <= nextWeek;
    })
    .sort(
      (a, b) => new Date(a.dueDate) - new Date(b.dueDate)
    );

  const overdueTasks = tasks.filter((task) =>
    isOverdue(task.dueDate, task.status)
  );

  const twoDaysLater = new Date();
  twoDaysLater.setDate(twoDaysLater.getDate() + 2);
  twoDaysLater.setHours(23, 59, 59, 999);

  const approachingTasks = tasks.filter((task) => {
    if (!task.dueDate || task.status === "Completed") {
      return false;
    }

    const dueDate = new Date(task.dueDate);
    return dueDate >= today && dueDate <= twoDaysLater;
  });

  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  );

  // Add task
  const handleTaskAdded = (newTask) => {
    setTasks((previousTasks) => [
      ...previousTasks.filter(
        (task) => task._id !== newTask._id
      ),
      newTask,
    ]);

    setShowAddTask(false);
  };

  // Quick status update
  const handleStatusChange = async (task, newStatus) => {
    if (task.status === newStatus) return;

    setUpdatingTaskId(task._id);

    try {
      const response = await api.put(`/tasks/${task._id}`, {
        status: newStatus,
      });

      const updatedTask = response.data.task || {
        ...task,
        status: newStatus,
      };

      setTasks((previousTasks) =>
        previousTasks.map((item) =>
          item._id === task._id ? updatedTask : item
        )
      );

      setViewingTask((previousTask) =>
        previousTask?._id === task._id
          ? updatedTask
          : previousTask
      );
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Failed to update task status."
      );
    } finally {
      setUpdatingTaskId(null);
    }
  };

  // Update task
  const handleTaskUpdated = (updatedTask) => {
    setTasks((previousTasks) =>
      previousTasks.map((task) =>
        task._id === updatedTask._id ? updatedTask : task
      )
    );

    setEditingTask(null);

    setViewingTask((previousTask) =>
      previousTask?._id === updatedTask._id
        ? updatedTask
        : previousTask
    );
  };

  // Delete task
  const handleDeleteTask = async (taskId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmDelete) return;

    try {
      await api.delete(`/tasks/${taskId}`);

      setTasks((previousTasks) =>
        previousTasks.filter((task) => task._id !== taskId)
      );

      if (editingTask?._id === taskId) {
        setEditingTask(null);
      }

      setViewingTask((previousTask) =>
        previousTask?._id === taskId ? null : previousTask
      );
    } catch (err) {
      alert(
        err.response?.data?.message || "Failed to delete task."
      );
    }
  };

  // Logout
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/login");
  };

  // Task action buttons
  const renderTaskActions = (task) => (
    <div className="task-actions">
      <button
        type="button"
        className="view-btn"
        onClick={() => setViewingTask(task)}
        title="View task details"
        aria-label={`View details for ${task.title}`}
      >
        <Eye size={18} />
      </button>

      <button
        type="button"
        className="edit-btn"
        onClick={() => {
          setShowAddTask(false);
          setEditingTask(task);
          setViewingTask(null);
        }}
        title="Edit task"
        aria-label={`Edit ${task.title}`}
      >
        <Pencil size={18} />
      </button>

      <button
        type="button"
        className="delete-btn"
        onClick={() => handleDeleteTask(task._id)}
        title="Delete task"
        aria-label={`Delete ${task.title}`}
      >
        <Trash2 size={18} />
      </button>
    </div>
  );

  return (
    <div className="dashboard-container">

      {/* Header */}
      <header className="dashboard-header">
        <div>
          <h1>Task Management Dashboard</h1>
          <p>Welcome, {user.name || "there"}!</p>
        </div>

        <div className="dashboard-header-actions">
          <button
            type="button"
            className="export-btn"
            onClick={() => exportTasksToCSV(tasks)}
            disabled={loading || tasks.length === 0}
          >
            <Download size={18} />
            Export Tasks
          </button>

          <button type="button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {/* Notifications */}
      <section className="notifications-section">
        <div className="notifications-heading">
          <h2>
            <Bell size={21} />
            Notifications
          </h2>
        </div>

        <div className="notification-list">

          <div className="notification-card overdue-notification">
            <AlertTriangle size={24} />
            <div>
              <h3>Overdue Tasks</h3>
              <p>{overdueTasks.length} tasks need your attention.</p>
            </div>
            <strong>{overdueTasks.length}</strong>
          </div>

          <div className="notification-card upcoming-notification">
            <Clock size={24} />
            <div>
              <h3>Upcoming Deadlines</h3>
              <p>{approachingTasks.length} tasks due within 2 days.</p>
            </div>
            <strong>{approachingTasks.length}</strong>
          </div>

          <div className="notification-card completed-notification">
            <CheckCircle size={24} />
            <div>
              <h3>Completed Tasks</h3>
              <p>You have completed {completedTasks.length} tasks.</p>
            </div>
            <strong>{completedTasks.length}</strong>
          </div>

        </div>

        {/* Push Notification Settings */}
        <div className="browser-notification">
          <h3>Push Notification Settings</h3>

          <p>
            Receive daily task reminders on your phone and laptop.
          </p>

          {pushEnabled ? (
            <>
              <p className="push-status">
                <CheckCircle size={18} />
                Push notifications are enabled for this device.
              </p>

              <div className="push-actions">
                <button
                  type="button"
                  onClick={handleTestNotification}
                  disabled={pushBusy}
                >
                  {pushBusy ? "Sending..." : "Send Test Notification"}
                </button>

                <button
                  type="button"
                  onClick={handleDisableNotifications}
                  disabled={pushBusy}
                >
                  Disable Notifications
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={handleEnableNotifications}
              disabled={
                pushBusy ||
                notificationPermission === "denied" ||
                notificationPermission === "unsupported"
              }
            >
              <Bell size={18} />
              {pushBusy ? "Enabling..." : "Enable Push Notifications"}
            </button>
          )}

          {pushMessage && (
            <p
              className={`push-message ${pushMessageType}`}
              role="status"
            >
              {pushMessage}
            </p>
          )}

          {notificationPermission === "denied" && (
            <p className="push-error">
              Notifications are blocked. Allow them in your browser
              site settings, then refresh this page.
            </p>
          )}

          {notificationPermission === "unsupported" && (
            <p className="push-error">
              Your browser does not support push notifications.
            </p>
          )}
        </div>
      </section>

      {/* Statistics */}
      <section className="dashboard-stats">
        <div className="stat-card">
          <h3>Total Tasks</h3>
          <p>{totalTasks}</p>
        </div>

        <div className="stat-card">
          <h3>Pending</h3>
          <p>{pending}</p>
        </div>

        <div className="stat-card">
          <h3>In Progress</h3>
          <p>{inProgress}</p>
        </div>

        <div className="stat-card">
          <h3>Completed</h3>
          <p>{completed}</p>
        </div>
      </section>

      {/* Progress */}
      <section className="progress-section">
        <div className="progress-heading">
          <h2>Overall Progress</h2>
          <span className="progress-percentage">
            {completionPercentage}%
          </span>
        </div>

        <div
          className="progress-bar"
          role="progressbar"
          aria-valuenow={completionPercentage}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div
            className="progress-fill"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>

        <p className="progress-description">
          {completed} of {totalTasks} tasks completed
        </p>
      </section>

      {/* Analytics */}
      <TaskAnalytics tasks={tasks} />

      {/* Calendar */}
      <TaskCalendar tasks={tasks} />

      {/* Activity History */}
      <ActivityHistory />

      {/* Upcoming Deadlines */}
      <section className="tasks-section">
        <div className="tasks-heading">
          <h2>Upcoming Deadlines</h2>
          <span>{upcomingTasks.length} tasks</span>
        </div>

        {upcomingTasks.length === 0 ? (
          <p>No upcoming deadlines in the next 7 days.</p>
        ) : (
          <div className="task-list">
            {upcomingTasks.map((task) => (
              <div className="task-card" key={task._id}>
                <div>
                  <h3>{task.title}</h3>

                  {task.description && <p>{task.description}</p>}

                  <p className="task-due-date">
                    Due: {new Date(task.dueDate).toLocaleDateString()}
                  </p>

                  <div className="task-badges">
                    <span
                      className={`status-badge ${task.status
                        .toLowerCase()
                        .replace(" ", "-")}`}
                    >
                      {task.status}
                    </span>

                    <span
                      className={`priority-badge ${task.priority.toLowerCase()}`}
                    >
                      {task.priority} Priority
                    </span>
                  </div>
                </div>

                {renderTaskActions(task)}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* My Tasks */}
      <section className="tasks-section">
        <div className="tasks-heading">
          <h2>My Tasks</h2>

          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setViewingTask(null);
              setShowAddTask((previous) => !previous);
            }}
          >
            {showAddTask ? "Cancel" : "+ Add New Task"}
          </button>
        </div>

        {/* Add Task Form */}
        {showAddTask && (
          <div ref={addTaskFormRef}>
            <AddTask
              onTaskAdded={handleTaskAdded}
              onClose={() => setShowAddTask(false)}
            />
          </div>
        )}

        {/* Search */}
        <div className="task-search">
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Filters */}
        <div className="task-filter">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="All">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>

          <select
            value={dueDateFilter}
            onChange={(e) => setDueDateFilter(e.target.value)}
          >
            <option value="All">All Due Dates</option>
            <option value="Overdue">Overdue</option>
            <option value="Today">Due Today</option>
            <option value="Tomorrow">Tomorrow</option>
            <option value="Next 7 Days">Next 7 Days</option>
            <option value="No Date">No Due Date</option>
          </select>

          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="dueDate">Due Date</option>
            <option value="priority">Priority: High to Low</option>
          </select>

          <button
            type="button"
            className="clear-filters-btn"
            onClick={handleClearFilters}
            disabled={!hasActiveFilters}
          >
            <RotateCcw size={16} />
            Clear Filters
          </button>
        </div>

        {/* Task List */}
        {loading ? (
          <p>Loading tasks...</p>
        ) : error ? (
          <p className="error-message">{error}</p>
        ) : sortedTasks.length === 0 ? (
          <p>
            {tasks.length === 0
              ? "No tasks yet. Add your first task!"
              : "No matching tasks found."}
          </p>
        ) : (
          <div className="task-list">
            {currentTasks.map((task) => (
              <div className="task-card" key={task._id}>
                {editingTask?._id === task._id ? (
                  <div ref={editTaskFormRef}>
                    <EditTask
                      task={task}
                      onTaskUpdated={handleTaskUpdated}
                      onClose={() => setEditingTask(null)}
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <h3>{task.title}</h3>

                      {task.description && (
                        <p>{task.description}</p>
                      )}

                      <div className="task-badges">
                        <span
                          className={`status-badge ${task.status
                            .toLowerCase()
                            .replace(" ", "-")}`}
                        >
                          {task.status}
                        </span>

                        <span
                          className={`priority-badge ${task.priority.toLowerCase()}`}
                        >
                          {task.priority} Priority
                        </span>
                      </div>

                      {/* Quick Status Update */}
                      <div className="quick-status">
                        <label htmlFor={`status-${task._id}`}>
                          Update Status:
                        </label>

                        <select
                          id={`status-${task._id}`}
                          value={task.status}
                          disabled={updatingTaskId === task._id}
                          onChange={(e) =>
                            handleStatusChange(task, e.target.value)
                          }
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>

                        {updatingTaskId === task._id && (
                          <span>Saving...</span>
                        )}
                      </div>

                      {task.dueDate && (
                        <p className="task-due-date">
                          Due:{" "}
                          {new Date(task.dueDate).toLocaleDateString()}

                          {isOverdue(task.dueDate, task.status) && (
                            <span className="overdue-badge">
                              Overdue
                            </span>
                          )}
                        </p>
                      )}
                    </div>

                    {renderTaskActions(task)}
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Selected Task Details Popup */}
      {viewingTask && (
        <TaskDetails
          task={viewingTask}
          onClose={() => setViewingTask(null)}
        />
      )}
    </div>
  );
}

export default Dashboard;
