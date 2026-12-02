
import "dotenv/config";
import cron from "node-cron";
import { createRequire } from "node:module";

import Task from "../models/Task.js";
import NotificationSubscription from "../models/NotificationSubscription.js";

const require = createRequire(import.meta.url);
const webpush = require("web-push");

// Configure VAPID authentication
webpush.setVapidDetails(
  process.env.VAPID_SUBJECT,
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

const sendDailyReminders = async () => {
  try {
    console.log("Starting daily task reminders...");

    // Find all incomplete tasks
    const tasks = await Task.find({
      status: { $in: ["Pending", "In Progress"] },
    }).lean();

    if (tasks.length === 0) {
      console.log("No pending tasks found.");
      return;
    }

    // Group tasks by user
    const tasksByUser = {};

    for (const task of tasks) {
      const userId = task.user.toString();

      if (!tasksByUser[userId]) {
        tasksByUser[userId] = [];
      }

      tasksByUser[userId].push(task);
    }

    // Send reminders to each user's subscribed devices
    for (const [userId, userTasks] of Object.entries(tasksByUser)) {
      const subscriptions = await NotificationSubscription.find({
        user: userId,
      });

      if (subscriptions.length === 0) continue;

      const taskTitles = userTasks
        .slice(0, 3)
        .map((task) => task.title)
        .join(", ");

      const remaining = userTasks.length - 3;

      const body =
        `You have ${userTasks.length} incomplete task(s): ${taskTitles}` +
        (remaining > 0 ? ` and ${remaining} more.` : ".");

      const payload = JSON.stringify({
        title: "Your Daily Task Reminder 🔔",
        body,
        url: "/dashboard",
      });

      for (const subscription of subscriptions) {
        try {
          await webpush.sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: subscription.keys,
            },
            payload
          );

          console.log(`Reminder sent to user ${userId}`);
        } catch (error) {
          console.error("Push notification failed:", error.message);

          // Remove expired subscriptions
          if (error.statusCode === 404 || error.statusCode === 410) {
            await NotificationSubscription.deleteOne({
              _id: subscription._id,
            });
          }
        }
      }
    }

    console.log("Daily task reminders completed.");
  } catch (error) {
    console.error("Daily reminder scheduler error:", error);
  }
};

// Run every day at 9:00 AM Indian Standard Time
export const startReminderScheduler = () => {
  cron.schedule(
    "0 9 * * *",
    () => {
      sendDailyReminders();
    },
    {
      timezone: "Asia/Kolkata",
    }
  );

  console.log("Daily reminder scheduler started: 9:00 AM IST");
};
