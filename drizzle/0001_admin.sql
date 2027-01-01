CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `account_user_id_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE TABLE `passkey` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text,
	`public_key` text NOT NULL,
	`user_id` text NOT NULL,
	`credential_id` text NOT NULL,
	`counter` integer NOT NULL,
	`device_type` text NOT NULL,
	`backed_up` integer NOT NULL,
	`transports` text,
	`created_at` integer,
	`aaguid` text,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `passkey_user_id_idx` ON `passkey` (`user_id`);--> statement-breakpoint
CREATE INDEX `passkey_credential_id_idx` ON `passkey` (`credential_id`);--> statement-breakpoint
CREATE TABLE `rate_limit` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`count` integer NOT NULL,
	`last_request` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rate_limit_key_unique` ON `rate_limit` (`key`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_user_id_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer NOT NULL,
	`image` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);--> statement-breakpoint
CREATE TABLE `media` (
	`key` text PRIMARY KEY NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `post_revisions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`translation_id` integer NOT NULL,
	`title` text NOT NULL,
	`excerpt` text NOT NULL,
	`content` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`translation_id`) REFERENCES `post_translations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `post_revisions_translation_idx` ON `post_revisions` (`translation_id`);--> statement-breakpoint
CREATE TABLE `slug_redirects` (
	`locale` text NOT NULL,
	`slug` text NOT NULL,
	`translation_id` integer NOT NULL,
	PRIMARY KEY(`locale`, `slug`),
	FOREIGN KEY (`translation_id`) REFERENCES `post_translations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_post_translations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`post_id` integer NOT NULL,
	`locale` text NOT NULL,
	`slug` text,
	`title` text DEFAULT '' NOT NULL,
	`excerpt` text DEFAULT '' NOT NULL,
	`content` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`published_at` integer,
	`published_revision_id` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`published_revision_id`) REFERENCES `post_revisions`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "post_translations_locale_check" CHECK("__new_post_translations"."locale" in ('uz', 'en', 'ru')),
	CONSTRAINT "post_translations_published_check" CHECK(("__new_post_translations"."published_at" is null) = ("__new_post_translations"."published_revision_id" is null) and ("__new_post_translations"."published_at" is null or "__new_post_translations"."slug" is not null))
);
--> statement-breakpoint
INSERT INTO `__new_post_translations`("id", "post_id", "locale", "slug", "title", "excerpt", "content", "version", "published_at", "published_revision_id", "created_at", "updated_at") SELECT "id", "post_id", "locale", "slug", "title", "excerpt", "content", 1, null, null, "created_at", "updated_at" FROM `post_translations`;--> statement-breakpoint
DROP TABLE `post_translations`;--> statement-breakpoint
ALTER TABLE `__new_post_translations` RENAME TO `post_translations`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `post_translations_post_locale_uq` ON `post_translations` (`post_id`,`locale`);--> statement-breakpoint
CREATE UNIQUE INDEX `post_translations_locale_slug_uq` ON `post_translations` (`locale`,`slug`);--> statement-breakpoint
CREATE INDEX `post_translations_locale_published_at_idx` ON `post_translations` (`locale`,`published_at`);--> statement-breakpoint
ALTER TABLE `posts` ADD `cover_key` text REFERENCES media(key);--> statement-breakpoint
-- Nashr etilgan postlarning joriy matni birinchi nusxaga aylanadi.
INSERT INTO `post_revisions`("id", "translation_id", "title", "excerpt", "content", "created_at") SELECT t."id", t."id", t."title", t."excerpt", t."content", t."updated_at" FROM `post_translations` t JOIN `posts` p ON p."id" = t."post_id" WHERE p."status" = 'published';--> statement-breakpoint
UPDATE `post_translations` SET "published_revision_id" = "id", "published_at" = (SELECT p."published_at" FROM `posts` p WHERE p."id" = "post_id") WHERE "id" IN (SELECT "translation_id" FROM `post_revisions`);--> statement-breakpoint
-- Intervyuda tanlangan mavzular.
INSERT INTO `tags`("slug") VALUES ('dasturlash-va-ai'), ('elektronika'), ('hayot'), ('oqish-va-tillar') ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO `tag_translations`("tag_id", "locale", "name")
SELECT tags."id", v."column2", v."column3" FROM (VALUES
	('dasturlash-va-ai', 'uz', 'Dasturlash va AI'), ('dasturlash-va-ai', 'en', 'Programming and AI'), ('dasturlash-va-ai', 'ru', 'Программирование и ИИ'),
	('elektronika', 'uz', 'Elektronika'), ('elektronika', 'en', 'Electronics'), ('elektronika', 'ru', 'Электроника'),
	('hayot', 'uz', 'Hayot'), ('hayot', 'en', 'Life'), ('hayot', 'ru', 'Жизнь'),
	('oqish-va-tillar', 'uz', 'Öqish va tillar'), ('oqish-va-tillar', 'en', 'Learning and languages'), ('oqish-va-tillar', 'ru', 'Учёба и языки')
) v JOIN `tags` ON tags."slug" = v."column1" WHERE true ON CONFLICT DO NOTHING;
