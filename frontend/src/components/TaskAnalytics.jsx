
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

function TaskAnalytics({ tasks }) {
  const statusData = [
    {
      name: "Pending",
      value: tasks.filter((task) => task.status === "Pending").length,
    },
    {
      name: "In Progress",
      value: tasks.filter((task) => task.status === "In Progress").length,
    },
    {
      name: "Completed",
      value: tasks.filter((task) => task.status === "Completed").length,
    },
  ];

  const priorityData = [
    {
      name: "Low",
      count: tasks.filter((task) => task.priority === "Low").length,
    },
    {
      name: "Medium",
      count: tasks.filter((task) => task.priority === "Medium").length,
    },
    {
      name: "High",
      count: tasks.filter((task) => task.priority === "High").length,
    },
  ];

  const COLORS = ["#f59e0b", "#3b82f6", "#22c55e"];

  return (
    <section className="analytics-section">
      <div className="analytics-heading">
        <h2>Task Analytics</h2>
        <p>Visual overview of your task progress</p>
      </div>

      <div className="analytics-grid">
        {/* Task Status Pie Chart */}
        <div className="analytics-card">
          <h3>Tasks by Status</h3>

          {tasks.length === 0 ? (
            <p>No task data available yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label
                >
                  {statusData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index]}
                    />
                  ))}
                </Pie>

                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Task Priority Bar Chart */}
        <div className="analytics-card">
          <h3>Tasks by Priority</h3>

          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={priorityData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />

              <Bar
                dataKey="count"
                name="Number of Tasks"
                fill="#6366f1"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}

export default TaskAnalytics;
