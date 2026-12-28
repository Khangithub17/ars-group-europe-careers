CREATE INDEX IF NOT EXISTS `applications_created_idx` ON `applications` (`created_at`, `id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `applications_status_idx` ON `applications` (`status`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `applications_notify_idx` ON `applications` (`notification_status`, `created_at`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `public_attempt_window_idx` ON `resume_upload_attempts` (`window_start`);
