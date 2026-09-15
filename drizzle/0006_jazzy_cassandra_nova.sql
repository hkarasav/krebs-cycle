ALTER TABLE `metabolite_datasets` ADD `name_key` text;--> statement-breakpoint
CREATE UNIQUE INDEX `metabolite_datasets_owner_name_key_unique` ON `metabolite_datasets` (`owner_email`,`name_key`);