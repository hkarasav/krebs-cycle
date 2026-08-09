CREATE TABLE `metabolite_datasets` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_email` text NOT NULL,
	`name` text NOT NULL,
	`sample_date` text DEFAULT '' NOT NULL,
	`lab_name` text DEFAULT '' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`measurements_json` text DEFAULT '{}' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
