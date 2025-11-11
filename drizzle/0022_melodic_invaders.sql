ALTER TABLE `user` ADD `user_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `user_user_id_unique` ON `user` (`user_id`);