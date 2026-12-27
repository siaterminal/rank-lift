CREATE TABLE `choice_studies` (
	`id` text PRIMARY KEY NOT NULL,
	`snapshot` text NOT NULL,
	`created_at` integer NOT NULL,
	`ends_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `choice_votes` (
	`id` text PRIMARY KEY NOT NULL,
	`study` text NOT NULL,
	`token_hash` text NOT NULL,
	`arm` text NOT NULL,
	`side` integer NOT NULL,
	`joined_at` integer NOT NULL,
	`choice` text,
	`voted_at` integer,
	`test` integer NOT NULL,
	FOREIGN KEY (`study`) REFERENCES `choice_studies`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `choice_study_token` ON `choice_votes` (`study`,`token_hash`,`test`);--> statement-breakpoint
CREATE INDEX `choice_study_group` ON `choice_votes` (`study`,`test`,`arm`);