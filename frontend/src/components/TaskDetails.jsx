
import React, { useEffect } from "react";
import {
  X,
  Calendar,
  Clock,
  Flag,
  CheckCircle,
} from "lucide-react";

function TaskDetails({ task, onClose }) {
  useEffect(() => {
    if (!task) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [task, onClose]);

  if (!task) return null;

  const formatDate = (date) => {
    if (!date) return "Not set";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not set";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
    >
      <div
        className="task-details-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-details-title"
      >
        <div className="task-details-header">
          <h2 id="task-details-title">Task Details</h2>

          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Close task details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="task-details-content">
          <h3>{task.title}</h3>

          <p className="task-details-description">
            {task.description || "No description provided."}
          </p>

          <div className="task-detail-row">
            <CheckCircle size={19} />
            <span>Status:</span>
            <strong>{task.status}</strong>
          </div>

          <div className="task-detail-row">
            <Flag size={19} />
            <span>Priority:</span>
            <strong>{task.priority}</strong>
          </div>

          <div className="task-detail-row">
            <Calendar size={19} />
            <span>Due Date:</span>
            <strong>{formatDate(task.dueDate)}</strong>
          </div>

          <div className="task-detail-row">
            <Clock size={19} />
            <span>Created On:</span>
            <strong>{formatDate(task.createdAt)}</strong>
          </div>
        </div>

        <div className="task-details-footer">
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default TaskDetails;
