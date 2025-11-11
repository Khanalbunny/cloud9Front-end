PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_coupons_used` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`coupon_id` integer NOT NULL,
	`order_id` text NOT NULL,
	`discount_amount` real NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`coupon_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_coupons_used`("id", "user_id", "coupon_id", "order_id", "discount_amount", "created_at") SELECT "id", "user_id", "coupon_id", "order_id", "discount_amount", "created_at" FROM `coupons_used`;--> statement-breakpoint
DROP TABLE `coupons_used`;--> statement-breakpoint
ALTER TABLE `__new_coupons_used` RENAME TO `coupons_used`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE TABLE `__new_loyalty_transactions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`order_id` text,
	`type` text NOT NULL,
	`points` integer NOT NULL,
	`description` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_loyalty_transactions`("id", "user_id", "order_id", "type", "points", "description", "created_at") SELECT "id", "user_id", "order_id", "type", "points", "description", "created_at" FROM `loyalty_transactions`;--> statement-breakpoint
DROP TABLE `loyalty_transactions`;--> statement-breakpoint
ALTER TABLE `__new_loyalty_transactions` RENAME TO `loyalty_transactions`;--> statement-breakpoint
CREATE TABLE `__new_notifications` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text,
	`title` text NOT NULL,
	`message` text NOT NULL,
	`type` text NOT NULL,
	`is_read` integer DEFAULT false,
	`related_order_id` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`related_order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_notifications`("id", "user_id", "title", "message", "type", "is_read", "related_order_id", "created_at") SELECT "id", "user_id", "title", "message", "type", "is_read", "related_order_id", "created_at" FROM `notifications`;--> statement-breakpoint
DROP TABLE `notifications`;--> statement-breakpoint
ALTER TABLE `__new_notifications` RENAME TO `notifications`;--> statement-breakpoint
CREATE TABLE `__new_order_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_id` text,
	`menu_item_id` integer,
	`quantity` integer NOT NULL,
	`price` real NOT NULL,
	`comment` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`menu_item_id`) REFERENCES `menu_items`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_order_items`("id", "order_id", "menu_item_id", "quantity", "price", "comment", "created_at") SELECT "id", "order_id", "menu_item_id", "quantity", "price", "comment", "created_at" FROM `order_items`;--> statement-breakpoint
DROP TABLE `order_items`;--> statement-breakpoint
ALTER TABLE `__new_order_items` RENAME TO `order_items`;--> statement-breakpoint
CREATE TABLE `__new_orders` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`total_amount` real NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`delivery_address` text NOT NULL,
	`phone` text NOT NULL,
	`alternate_phone` text,
	`notes` text,
	`order_type` text NOT NULL,
	`payment_method` text NOT NULL,
	`payment_status` text DEFAULT 'pending' NOT NULL,
	`cancellation_reason` text,
	`promo_code` text,
	`promo_discount` real,
	`loyalty_points_used` integer DEFAULT 0,
	`loyalty_amount_redeemed` real DEFAULT 0,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_orders`("id", "user_id", "total_amount", "status", "delivery_address", "phone", "alternate_phone", "notes", "order_type", "payment_method", "payment_status", "cancellation_reason", "promo_code", "promo_discount", "loyalty_points_used", "loyalty_amount_redeemed", "created_at") SELECT "id", "user_id", "total_amount", "status", "delivery_address", "phone", "alternate_phone", "notes", "order_type", "payment_method", "payment_status", "cancellation_reason", "promo_code", "promo_discount", "loyalty_points_used", "loyalty_amount_redeemed", "created_at" FROM `orders`;--> statement-breakpoint
DROP TABLE `orders`;--> statement-breakpoint
ALTER TABLE `__new_orders` RENAME TO `orders`;--> statement-breakpoint
CREATE TABLE `__new_reviews` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text,
	`menu_item_id` integer,
	`order_id` text,
	`rating` integer NOT NULL,
	`comment` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`menu_item_id`) REFERENCES `menu_items`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_reviews`("id", "user_id", "menu_item_id", "order_id", "rating", "comment", "created_at", "updated_at") SELECT "id", "user_id", "menu_item_id", "order_id", "rating", "comment", "created_at", "updated_at" FROM `reviews`;--> statement-breakpoint
DROP TABLE `reviews`;--> statement-breakpoint
ALTER TABLE `__new_reviews` RENAME TO `reviews`;