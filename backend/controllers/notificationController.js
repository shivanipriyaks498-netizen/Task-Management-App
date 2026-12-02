import "dotenv/config";
import { createRequire } from "node:module";
import NotificationSubscription from "../models/NotificationSubscription.js";

const require = createRequire(import.meta.url);
const webpush = require("web-push");

const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
const subject = process.env.VAPID_SUBJECT?.trim();

if (!publicKey || !privateKey || !subject) {
  throw new Error("Missing VAPID environment variables");
}

webpush.setVapidDetails(
  subject,
  publicKey,
  privateKey
);

console.log("VAPID configuration loaded successfully");

// Save a device's push subscription

export const subscribeToNotifications = async (req, res) => {
  try {
    const { endpoint, keys } = req.body;

    console.log("Subscription request received");
    console.log("Logged-in user:", req.user._id);

    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({
        success: false,
        message: "Invalid push subscription.",
      });
    }

    const savedSubscription =
      await NotificationSubscription.findOneAndUpdate(
        { endpoint },
        {
          user: req.user._id,
          endpoint,
          keys,
        },
        {
          upsert: true,
          new: true,
          runValidators: true,
        }
      );

    console.log("Subscription saved:", savedSubscription._id);

    return res.status(201).json({
      success: true,
      message: "Notifications enabled for this device.",
    });

  } catch (error) {
    console.error("Subscription save error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Remove a device's subscription
export const unsubscribeFromNotifications = async (req, res) => {
  try {
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({
        success: false,
        message: "Subscription endpoint is required.",
      });
    }

    await NotificationSubscription.deleteOne({
      user: req.user._id,
      endpoint,
    });

    res.json({
      success: true,
      message: "Notifications disabled for this device.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not remove notification subscription.",
    });
  }
};

// Send a test notification to the logged-in user's devices
export const sendTestNotification = async (req, res) => {
  try {
    const subscriptions = await NotificationSubscription.find({
      user: req.user._id,
    });

    if (!subscriptions.length) {
  return res.status(400).json({
    success: false,
    message: "No notification devices are subscribed. Please enable notifications again.",
  });
}

    const payload = JSON.stringify({
      title: "Task Management App",
      body: "Push notifications are working!",
      url: "/",
    });

    const results = await Promise.allSettled(
      subscriptions.map(async (subscription) => {
        const pushSubscription = {
          endpoint: subscription.endpoint,
          keys: subscription.keys,
        };

        try {
          await webpush.sendNotification(
            pushSubscription,
            payload
          );
        } catch (error) {
          if (error.statusCode === 404 || error.statusCode === 410) {
            await NotificationSubscription.deleteOne({
              _id: subscription._id,
            });
          }

          throw error;
        }
      })
    );

    const successful = results.filter(
      (result) => result.status === "fulfilled"
    ).length;

    res.json({
      success: successful > 0,
      message: `Test notification sent to ${successful} device(s).`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not send test notification.",
    });
  }
};
