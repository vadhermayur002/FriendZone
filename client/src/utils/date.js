// ===============================
// utils/date.js
// WhatsApp Style Date & Time Utils
// ===============================

/**
 * Format message time
 * Example: 02:22 pm
 */
export function formatTime(date) {
  if (!date) return "";

  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}

/**
 * Format date label between messages
 * Today / Yesterday / 12/10/2025
 */
export function formatDateLabel(date) {
  if (!date) return "";

  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  // remove time part
  const dDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const tDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const yDate = new Date(
    yesterday.getFullYear(),
    yesterday.getMonth(),
    yesterday.getDate()
  );

  if (dDate.getTime() === tDate.getTime()) {
    return "Today";
  }

  if (dDate.getTime() === yDate.getTime()) {
    return "Yesterday";
  }

  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

/**
 * Safe full datetime (debug / logs)
 */
export function formatFullDateTime(date) {
  if (!date) return "";

  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  return (
    d.toLocaleDateString("en-IN") +
    " " +
    d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    })
  );
}
