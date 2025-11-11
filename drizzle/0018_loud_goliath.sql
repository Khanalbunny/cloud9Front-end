ALTER TABLE `user` ADD `latitude` real;--> statement-breakpoint
ALTER TABLE `user` ADD `longitude` real;--> statement-breakpoint
CREATE UNIQUE INDEX `user_phone_unique` ON `user` (`phone`);