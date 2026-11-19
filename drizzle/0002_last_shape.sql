CREATE TABLE `repair_records` (
	`owner_id` text NOT NULL,
	`id` text NOT NULL,
	`name` text NOT NULL,
	`trade` text NOT NULL,
	`notes` text NOT NULL,
	`message` text NOT NULL,
	`photo_ids` text NOT NULL,
	`versions` text NOT NULL,
	`updated` text NOT NULL,
	PRIMARY KEY(`owner_id`, `id`)
);
