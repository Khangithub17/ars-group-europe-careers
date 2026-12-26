ALTER TABLE `applications` ADD `notification_status` text DEFAULT 'not_requested' NOT NULL;--> statement-breakpoint
ALTER TABLE `applications` ADD `notification_sent_at` text;--> statement-breakpoint
ALTER TABLE `applications` ADD `notification_message_id` text;