
import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

function TaskCalendar({ tasks = [] }) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthName = currentDate.toLocaleString("default", {
    month: "long",
    year: "numeric",
  });

  const previousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const getTasksForDate = (day) => {
    return tasks.filter((task) => {
      if (!task.dueDate) return false;

      const dueDate = new Date(task.dueDate);

      return (
        dueDate.getDate() === day &&
        dueDate.getMonth() === month &&
        dueDate.getFullYear() === year
      );
    });
  };

  const calendarDays = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  return (
    <div className="task-calendar">
      <div className="calendar-header">
        <h2>Task Calendar</h2>

        <div className="calendar-navigation">
          <button type="button" onClick={previousMonth}>
            <ChevronLeft size={20} />
          </button>

          <h3>{monthName}</h3>

          <button type="button" onClick={nextMonth}>
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className="calendar-grid">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
          (day) => (
            <div className="calendar-weekday" key={day}>
              {day}
            </div>
          )
        )}

        {calendarDays.map((day, index) => (
          <div className="calendar-day" key={index}>
            {day && (
              <>
                <span className="calendar-date">{day}</span>

                <div className="calendar-day-tasks">
                  {getTasksForDate(day).map((task) => (
                    <div
                      className={`calendar-task ${
                        task.status === "Completed"
                          ? "calendar-task-completed"
                          : ""
                      }`}
                      key={task._id}
                      title={task.title}
                    >
                      {task.title}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      <p className="calendar-note">
        Tasks are displayed according to their due dates.
      </p>
    </div>
  );
}

export default TaskCalendar;
