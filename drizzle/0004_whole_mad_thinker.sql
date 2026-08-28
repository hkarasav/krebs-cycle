CREATE TABLE `dataset_revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`dataset_id` text NOT NULL,
	`owner_email` text NOT NULL,
	`snapshot_json` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `dataset_revisions_owner_dataset_idx` ON `dataset_revisions` (`owner_email`,`dataset_id`);