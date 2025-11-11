CREATE TABLE `offer_notifications` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`offer_id` integer,
	`user_id` text,
	`notification_sent` integer DEFAULT true,
	`email_sent` integer DEFAULT false,
	`created_at` text NOT NULL,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `orders` ADD `promo_code` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `promo_discount` real;--> statement-breakpoint
ALTER TABLE `orders` ADD `loyalty_points_used` integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE `orders` ADD `loyalty_amount_redeemed` real DEFAULT 0;