CREATE TABLE `lab_import_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_email` text NOT NULL,
	`name` text NOT NULL,
	`header_signature` text DEFAULT '' NOT NULL,
	`mapping_json` text DEFAULT '{}' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `lab_import_profiles_owner_updated_idx` ON `lab_import_profiles` (`owner_email`,`updated_at`);