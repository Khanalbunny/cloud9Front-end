ALTER TABLE `user` ADD `phone` text;--> statement-breakpoint
ALTER TABLE `user` ADD `location` text;--> statement-breakpoint
ALTER TABLE `user` ADD `is_deleted` integer DEFAULT false;--> statement-breakpoint
ALTER TABLE `user` ADD `gender_updated` integer DEFAULT false;--> statement-breakpoint
ALTER TABLE `user` ADD `deletion_reason` text;--> statement-breakpoint
ALTER TABLE `user` ADD `deleted_at` integer;