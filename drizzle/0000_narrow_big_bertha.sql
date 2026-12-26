CREATE TABLE `api_cache` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`saved_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`offer` text NOT NULL,
	`evidence` text NOT NULL,
	`demo` integer NOT NULL,
	`created_at` integer NOT NULL,
	`ends_at` integer NOT NULL,
	`target` integer NOT NULL,
	`baseline` integer NOT NULL,
	`mde` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `campaign_owner` ON `campaigns` (`owner`);--> statement-breakpoint
CREATE TABLE `participants` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign` text NOT NULL,
	`token_hash` text NOT NULL,
	`arm` text NOT NULL,
	`code` text NOT NULL,
	`joined_at` integer NOT NULL,
	`claimed_at` integer,
	`redeemed_at` integer,
	FOREIGN KEY (`campaign`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `campaign_token` ON `participants` (`campaign`,`token_hash`);--> statement-breakpoint
CREATE UNIQUE INDEX `coupon_code` ON `participants` (`code`);--> statement-breakpoint
CREATE INDEX `campaign_participant` ON `participants` (`campaign`);