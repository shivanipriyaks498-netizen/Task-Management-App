
function exportTasksToCSV(tasks) {
  if (!tasks || tasks.length === 0) {
    alert("No tasks available to export!");
    return;
  }

  const headers = [
    "Title",
    "Description",
    "Status",
    "Priority",
    "Due Date",
    "Created Date",
  ];

  const escapeCSV = (value) => {
    const text = value == null ? "" : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  };

  const rows = tasks.map((task) => [
    task.title,
    task.description,
    task.status,
    task.priority,
    task.dueDate
      ? new Date(task.dueDate).toLocaleDateString()
      : "Not set",
    task.createdAt
      ? new Date(task.createdAt).toLocaleDateString()
      : "Not available",
  ]);

  const csvContent = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) => row.map(escapeCSV).join(",")),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "my-tasks.csv";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

export default exportTasksToCSV;
