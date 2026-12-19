const Notification = require('../models/Notification');

async function createNotification({
  user,
  type,
  title,
  message,
  relatedItem = null,
  relatedMatch = null,
  relatedClaim = null,
}) {
  if (!user) return null;
  return Notification.create({
    user,
    type,
    title,
    message,
    relatedItem,
    relatedMatch,
    relatedClaim,
  });
}

async function createManyNotifications(entries) {
  const valid = entries.filter((entry) => entry && entry.user);
  if (!valid.length) return [];
  return Notification.insertMany(valid);
}

module.exports = { createNotification, createManyNotifications };
