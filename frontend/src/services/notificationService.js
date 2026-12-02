
import api from "./api.js";

// Convert the public VAPID key to the format required by PushManager
function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);

  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);

  return Uint8Array.from(rawData, (char) => char.charCodeAt(0));
}

// Enable push notifications for this device
export const enableNotifications = async () => {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    throw new Error("Push notifications are not supported in this browser.");
  }

  if (!("Notification" in window)) {
    throw new Error("Browser notifications are not supported.");
  }

  const permission = await Notification.requestPermission();

  if (permission !== "granted") {
    throw new Error("Notification permission was not granted.");
  }

  const registration = await navigator.serviceWorker.ready;

  const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;

  if (!publicKey) {
    throw new Error("VAPID public key is missing from frontend .env.");
  }

  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  await api.post("/notifications/subscribe", subscription.toJSON());

  return "Notifications enabled successfully!";
};

// Send a test push notification
export const sendTestNotification = async () => {
  const response = await api.post("/notifications/test");

  return response.data.message;
};

// Disable notifications for this device
export const disableNotifications = async () => {
  const registration = await navigator.serviceWorker.ready;

  const subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    return "This device is not subscribed.";
  }

  await api.post("/notifications/unsubscribe", {
    endpoint: subscription.endpoint,
  });

  await subscription.unsubscribe();

  return "Notifications disabled successfully.";
};
