ALTER TABLE `user` ADD `battery_level` text;--> statement-breakpoint
ALTER TABLE `user` ADD `battery_charging` integer;--> statement-breakpoint
ALTER TABLE `user` ADD `battery_last_updated` integer;--> statement-breakpoint
ALTER TABLE `user_sessions` ADD `battery_level` text;--> statement-breakpoint
ALTER TABLE `user_sessions` ADD `battery_charging` integer;