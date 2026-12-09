-- A profile can now hold several email addresses: account settings move to their own table.
CREATE TABLE `mail_account` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`profile_id` integer NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`email` text NOT NULL,
	`description` text,
	`sender_name` text,
	`username` text,
	`mail_type` text DEFAULT 'imap' NOT NULL,
	`imap_host` text,
	`imap_port` integer DEFAULT 993,
	`imap_ssl` integer DEFAULT true NOT NULL,
	`smtp_host` text,
	`smtp_port` integer DEFAULT 587,
	`smtp_ssl` integer DEFAULT true NOT NULL,
	`exchange_host` text,
	`exchange_ssl` integer DEFAULT true NOT NULL,
	`caldav_enabled` integer DEFAULT false NOT NULL,
	`caldav_host` text,
	`caldav_port` integer DEFAULT 443,
	`caldav_ssl` integer DEFAULT true NOT NULL,
	`caldav_principal_url` text,
	`carddav_enabled` integer DEFAULT false NOT NULL,
	`carddav_host` text,
	`carddav_port` integer DEFAULT 443,
	`carddav_ssl` integer DEFAULT true NOT NULL,
	`carddav_principal_url` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `profile`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
-- A profile can now set up several email addresses. Each existing profile keeps its address as its first account,
-- named like the profile so the device shows the same account name as before.
INSERT INTO `mail_account` (profile_id, position, description, email, sender_name, username, mail_type, imap_host, imap_port, imap_ssl, smtp_host, smtp_port, smtp_ssl, exchange_host, exchange_ssl, caldav_enabled, caldav_host, caldav_port, caldav_ssl, caldav_principal_url, carddav_enabled, carddav_host, carddav_port, carddav_ssl, carddav_principal_url, created_at, updated_at)
SELECT id, 0, name, email, sender_name, username, mail_type, imap_host, imap_port, imap_ssl, smtp_host, smtp_port, smtp_ssl, exchange_host, exchange_ssl, caldav_enabled, caldav_host, caldav_port, caldav_ssl, caldav_principal_url, carddav_enabled, carddav_host, carddav_port, carddav_ssl, carddav_principal_url, created_at, updated_at FROM `profile`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `email`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `sender_name`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `username`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `mail_type`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `imap_host`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `imap_port`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `imap_ssl`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `smtp_host`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `smtp_port`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `smtp_ssl`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `exchange_host`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `exchange_ssl`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `caldav_enabled`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `caldav_host`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `caldav_port`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `caldav_ssl`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `caldav_principal_url`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `carddav_enabled`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `carddav_host`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `carddav_port`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `carddav_ssl`;--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `carddav_principal_url`;