CREATE TABLE `treatment_records` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_key` text NOT NULL,
	`kind` text NOT NULL,
	`payload_json` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `treatment_records_owner_id_idx` ON `treatment_records` (`owner_key`,`id`);