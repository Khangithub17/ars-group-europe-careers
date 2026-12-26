import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const content = sqliteTable('site_content', {key: text('key').primaryKey(), value: text('value').notNull()});
export const applications = sqliteTable('applications', {
 id: text('id').primaryKey(), data: text('data').notNull(), status: text('status').notNull().default('New'), createdAt: text('created_at').notNull(),
 notificationStatus: text('notification_status').notNull().default('not_requested'),
 notificationSentAt: text('notification_sent_at'),
 notificationMessageId: text('notification_message_id'),
});

export const adminLoginAttempts = sqliteTable('admin_login_attempts', {key:text('key').primaryKey(),attempts:integer('attempts').notNull(),windowStart:integer('window_start').notNull()});
