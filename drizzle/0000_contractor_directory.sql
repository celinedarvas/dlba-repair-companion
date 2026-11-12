CREATE TABLE `contractor_listings` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`trade` text NOT NULL,
	`phone` text NOT NULL,
	`website` text NOT NULL,
	`area` text NOT NULL,
	`address` text NOT NULL,
	`created` integer NOT NULL
);
