import { sqliteTable, text, integer, blob, primaryKey, index } from 'drizzle-orm/sqlite-core';
export const content = sqliteTable('site_content', {key: text('key').primaryKey(), value: text('value').notNull()});
export const applications = sqliteTable('applications', {
 id: text('id').primaryKey(), data: text('data').notNull(), status: text('status').notNull().default('New'), createdAt: text('created_at').notNull(),
 notificationStatus: text('notification_status').notNull().default('not_requested'),
 notificationSentAt: text('notification_sent_at'),
 notificationMessageId: text('notification_message_id'),
}, t=>[index('applications_created_idx').on(t.createdAt,t.id),index('applications_status_idx').on(t.status),index('applications_notify_idx').on(t.notificationStatus,t.createdAt)]);

export const adminLoginAttempts = sqliteTable('admin_login_attempts', {key:text('key').primaryKey(),attempts:integer('attempts').notNull(),windowStart:integer('window_start').notNull()});

export const resumeChunks = sqliteTable('resume_chunks', {
 applicationId: text('application_id').notNull().references(()=>applications.id,{onDelete:'cascade'}),
 part: integer('part').notNull(),
 bytes: blob('bytes',{mode:'buffer'}).notNull(),
}, t=>[primaryKey({columns:[t.applicationId,t.part]})]);
export const resumeUploadAttempts = sqliteTable('resume_upload_attempts', {
 key:text('key').primaryKey(), attempts:integer('attempts').notNull(), windowStart:integer('window_start').notNull(),
}, t=>[index('public_attempt_window_idx').on(t.windowStart)]);
