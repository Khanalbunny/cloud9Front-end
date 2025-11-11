CREATE TABLE `user_sessions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`browser` text NOT NULL,
	`device` text NOT NULL,
	`device_model` text,
	`start_time` integer NOT NULL,
	`end_time` integer,
	`duration` integer DEFAULT 0,
	`pages_visited` integer DEFAULT 0,
	`orders_placed` integer DEFAULT 0,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `user` ADD `browser` text;--> statement-breakpoint
ALTER TABLE `user` ADD `device` text;--> statement-breakpoint
ALTER TABLE `user` ADD `device_model` text;--> statement-breakpoint
ALTER TABLE `user` ADD `visit_count` integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE `user` ADD `last_visit_at` integer;--> statement-breakpoint
ALTER TABLE `user` ADD `total_time_spent` integer DEFAULT 0;