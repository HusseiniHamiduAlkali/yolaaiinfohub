const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  body: { type: String, required: true, trim: true, maxlength: 2000 },
  url: { type: String, trim: true, default: '/index.html' },
  category: { type: String, enum: ['General', 'EcoInfo'], default: 'General' },
  sourceKey: { type: String, trim: true, default: undefined },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true, strict: true });
announcementSchema.index({ sourceKey: 1 }, { unique: true, sparse: true });

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  announcementId: { type: mongoose.Schema.Types.ObjectId, ref: 'NotificationAnnouncement', required: true },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  body: { type: String, required: true, trim: true, maxlength: 2000 },
  url: { type: String, trim: true, default: '/index.html' },
  category: { type: String, enum: ['General', 'EcoInfo'], default: 'General' },
  readAt: { type: Date, default: null }
}, { timestamps: true, strict: true });
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, announcementId: 1 }, { unique: true });

const pushSubscriptionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  endpoint: { type: String, required: true, unique: true },
  expirationTime: { type: Number, default: null },
  keys: {
    p256dh: { type: String, required: true },
    auth: { type: String, required: true }
  }
}, { timestamps: true, strict: true });
pushSubscriptionSchema.index({ userId: 1 });

const newsletterDeliverySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  issueKey: { type: String, required: true },
  status: { type: String, enum: ['pending', 'sending', 'sent', 'failed'], default: 'pending' },
  attempts: { type: Number, default: 0 },
  leaseUntil: { type: Date, default: null },
  lastError: { type: String, default: '' },
  sentAt: { type: Date, default: null }
}, { timestamps: true, strict: true });
newsletterDeliverySchema.index({ userId: 1, issueKey: 1 }, { unique: true });
newsletterDeliverySchema.index({ issueKey: 1, status: 1 });

module.exports = {
  NotificationAnnouncement: mongoose.models.NotificationAnnouncement
    || mongoose.model('NotificationAnnouncement', announcementSchema),
  UserNotification: mongoose.models.UserNotification
    || mongoose.model('UserNotification', notificationSchema),
  PushSubscription: mongoose.models.PushSubscription
    || mongoose.model('PushSubscription', pushSubscriptionSchema),
  NewsletterDelivery: mongoose.models.NewsletterDelivery
    || mongoose.model('NewsletterDelivery', newsletterDeliverySchema)
};
