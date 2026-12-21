CREATE TABLE `planets` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`desc` text DEFAULT '' NOT NULL,
	`url` text DEFAULT '' NOT NULL,
	`sector_id` text NOT NULL,
	`icon` text DEFAULT 'dot' NOT NULL,
	`status` text DEFAULT 'online' NOT NULL,
	`sample` integer DEFAULT false NOT NULL,
	`appearance_type` text,
	`appearance_size` text,
	`appearance_ring` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`sector_id`) REFERENCES `sectors`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `planets_sector_idx` ON `planets` (`sector_id`);--> statement-breakpoint
CREATE TABLE `sectors` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`en` text DEFAULT '' NOT NULL,
	`color` text NOT NULL,
	`ord` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text DEFAULT '' NOT NULL,
	`updated_at` integer NOT NULL
);
