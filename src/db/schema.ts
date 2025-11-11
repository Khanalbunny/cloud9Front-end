import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull().unique(),
  password: text('password').notNull(),
  createdAt: text('created_at').notNull(),
});

export const menuItems = sqliteTable('menu_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  description: text('description'),
  category: text('category').notNull(),
  price: real('price').notNull(),
  imageUrl: text('image_url'),
  isAvailable: integer('is_available', { mode: 'boolean' }).default(true),
  createdAt: text('created_at').notNull(),
});

export const orders = sqliteTable('orders', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => user.id),
  totalAmount: real('total_amount').notNull(),
  status: text('status').notNull().default('pending'),
  deliveryAddress: text('delivery_address').notNull(),
  phone: text('phone').notNull(),
  alternatePhone: text('alternate_phone'),
  notes: text('notes'),
  orderType: text('order_type').notNull(),
  paymentMethod: text('payment_method').notNull(),
  paymentStatus: text('payment_status').notNull().default('pending'),
  cancellationReason: text('cancellation_reason'),
  promoCode: text('promo_code'),
  promoDiscount: real('promo_discount'),
  loyaltyPointsUsed: integer('loyalty_points_used').default(0),
  loyaltyAmountRedeemed: real('loyalty_amount_redeemed').default(0),
  deliveryFee: real('delivery_fee').default(0),
  createdAt: text('created_at').notNull(),
});

export const orderItems = sqliteTable('order_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderId: text('order_id').references(() => orders.id),
  menuItemId: integer('menu_item_id').references(() => menuItems.id),
  quantity: integer('quantity').notNull(),
  price: real('price').notNull(),
  comment: text('comment'),
  createdAt: text('created_at').notNull(),
});


// Auth tables for better-auth
export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" })
    .$defaultFn(() => false)
    .notNull(),
  image: text("image"),
  gender: text("gender"),
  phone: text("phone").unique(),
  userId: text("user_id").unique(),
  location: text("location"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  dateOfBirth: text("date_of_birth"),
  isDeleted: integer("is_deleted", { mode: "boolean" }).default(false),
  genderUpdated: integer("gender_updated", { mode: "boolean" }).default(false),
  deletionReason: text("deletion_reason"),
  deletedAt: integer("deleted_at", { mode: "timestamp" }),
  isAdmin: integer("is_admin", { mode: "boolean" }).default(false),
  browser: text("browser"),
  device: text("device"),
  deviceModel: text("device_model"),
  networkType: text("network_type"),
  connectionSpeed: text("connection_speed"),
  connectionQuality: text("connection_quality"),
  visitCount: integer("visit_count").default(0),
  lastVisitAt: integer("last_visit_at", { mode: "timestamp" }),
  totalTimeSpent: integer("total_time_spent").default(0),
  batteryLevel: text("battery_level"),
  batteryCharging: integer("battery_charging", { mode: "boolean" }),
  batteryLastUpdated: integer("battery_last_updated", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .$defaultFn(() => new Date())
    .notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .$defaultFn(() => new Date())
    .notNull(),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: integer("access_token_expires_at", {
    mode: "timestamp",
  }),
  refreshTokenExpiresAt: integer("refresh_token_expires_at", {
    mode: "timestamp",
  }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(
    () => new Date(),
  ),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(
    () => new Date(),
  ),
});

export const otps = sqliteTable('otps', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull(),
  otp: text('otp').notNull(),
  expiresAt: integer('expires_at').notNull(),
  createdAt: integer('created_at').notNull(),
});

export const carts = sqliteTable('carts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').references(() => user.id),
  menuItemId: integer('menu_item_id').references(() => menuItems.id),
  quantity: integer('quantity').notNull(),
  comment: text('comment'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const addresses = sqliteTable('addresses', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').references(() => user.id),
  locationStreet: text('location_street').notNull(),
  landmark: text('landmark').notNull(),
  path: text('path').notNull(),
  houseNumber: text('house_number'),
  phone: text('phone').notNull(),
  isDefault: integer('is_default', { mode: 'boolean' }).default(false),
  latitude: real('latitude'),
  longitude: real('longitude'),
  createdAt: text('created_at').notNull(),
});

export const notifications = sqliteTable('notifications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').references(() => user.id),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull(),
  isRead: integer('is_read', { mode: 'boolean' }).default(false),
  relatedOrderId: text('related_order_id').references(() => orders.id),
  createdAt: text('created_at').notNull(),
});

export const categories = sqliteTable('categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
  displayOrder: integer('display_order').default(0),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const reviews = sqliteTable('reviews', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').references(() => user.id),
  menuItemId: integer('menu_item_id').references(() => menuItems.id),
  orderId: text('order_id').references(() => orders.id),
  rating: integer('rating').notNull(),
  comment: text('comment'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const bookings = sqliteTable('bookings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').references(() => user.id),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  bookingDate: text('booking_date').notNull(),
  bookingTime: text('booking_time').notNull(),
  guests: integer('guests').notNull(),
  notes: text('notes'),
  status: text('status').notNull().default('pending'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

export const userSessions = sqliteTable('user_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').references(() => user.id, { onDelete: 'cascade' }).notNull(),
  browser: text('browser').notNull(),
  device: text('device').notNull(),
  deviceModel: text('device_model'),
  networkType: text('network_type'),
  connectionSpeed: text('connection_speed'),
  connectionQuality: text('connection_quality'),
  batteryLevel: text('battery_level'),
  batteryCharging: integer('battery_charging', { mode: 'boolean' }),
  startTime: integer('start_time', { mode: 'timestamp' }).$defaultFn(() => new Date()).notNull(),
  endTime: integer('end_time', { mode: 'timestamp' }),
  duration: integer('duration').default(0),
  pagesVisited: integer('pages_visited').default(0),
  ordersPlaced: integer('orders_placed').default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()).notNull(),
});

export const offers = sqliteTable('offers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  code: text('code').notNull().unique(),
  title: text('title').notNull(),
  type: text('type').notNull(),
  value: real('value').notNull(),
  minOrder: real('min_order').notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  usageLimit: integer('usage_limit'),
  usageCount: integer('usage_count').notNull().default(0),
  perUserLimit: integer('per_user_limit'),
  status: text('status').notNull().default('active'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const loyaltyPoints = sqliteTable('loyalty_points', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').references(() => user.id).notNull(),
  pointsEarned: integer('points_earned').notNull().default(0),
  pointsRedeemed: integer('points_redeemed').notNull().default(0),
  currentBalance: integer('current_balance').notNull().default(0),
  conversionRate: real('conversion_rate').notNull().default(0.05),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const loyaltyTransactions = sqliteTable('loyalty_transactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').references(() => user.id).notNull(),
  orderId: text('order_id').references(() => orders.id),
  type: text('type').notNull(),
  points: integer('points').notNull(),
  description: text('description').notNull(),
  createdAt: text('created_at').notNull(),
});

export const couponsUsed = sqliteTable('coupons_used', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').references(() => user.id).notNull(),
  couponId: integer('coupon_id').references(() => offers.id).notNull(),
  orderId: text('order_id').references(() => orders.id).notNull(),
  discountAmount: real('discount_amount').notNull(),
  createdAt: text('created_at').notNull(),
});

export const recommendations = sqliteTable('recommendations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').references(() => user.id).notNull(),
  menuItemId: integer('menu_item_id').references(() => menuItems.id).notNull(),
  score: real('score').notNull(),
  reason: text('reason').notNull(),
  badge: text('badge'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const adminPicks = sqliteTable('admin_picks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  menuItemId: integer('menu_item_id').references(() => menuItems.id).notNull(),
  priority: integer('priority').notNull().default(0),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull(),
});

export const offerNotifications = sqliteTable('offer_notifications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  offerId: integer('offer_id').references(() => offers.id),
  userId: text('user_id').references(() => user.id),
  notificationSent: integer('notification_sent', { mode: 'boolean' }).default(true),
  emailSent: integer('email_sent', { mode: 'boolean' }).default(false),
  createdAt: text('created_at').notNull(),
});

export const loyaltySettings = sqliteTable('loyalty_settings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  settingKey: text('setting_key').notNull().unique(),
  settingValue: text('setting_value').notNull(),
  description: text('description'),
  updatedAt: text('updated_at').notNull(),
});