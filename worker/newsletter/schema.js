// Additive D1 schema. The private portal can initialize it without altering existing tables.
export const NAMES = `CREATE TABLE IF NOT EXISTS newsletter_names (
  subscriber_id INTEGER PRIMARY KEY REFERENCES newsletter_subscribers(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 100)
)`;
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS newsletter_settings (
    id INTEGER PRIMARY KEY CHECK(id = 1), enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1))
  )`,
  "INSERT OR IGNORE INTO newsletter_settings(id,enabled) VALUES(1,0)",
  `CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL CHECK(status IN ('pending','active','unsubscribed','suppressed')),
    language TEXT NOT NULL DEFAULT 'ne' CHECK(language IN ('ne','en')),
    created_at INTEGER NOT NULL, confirmed_at INTEGER, opted_out_at INTEGER,
    verify_hash TEXT UNIQUE, verify_expires INTEGER, unsubscribe_token TEXT NOT NULL UNIQUE,
    consent_version TEXT NOT NULL
  )`,
  NAMES,
  `CREATE TABLE IF NOT EXISTS newsletter_signup_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, created_at INTEGER NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS newsletter_signup_time ON newsletter_signup_attempts(created_at)',
  'CREATE INDEX IF NOT EXISTS newsletter_signup_email ON newsletter_signup_attempts(email,created_at)',
  `CREATE TABLE IF NOT EXISTS newsletter_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL COLLATE NOCASE UNIQUE
  )`,
  "INSERT OR IGNORE INTO newsletter_groups(name) VALUES('Regular Readers')",
  `CREATE TABLE IF NOT EXISTS newsletter_group_members (
    group_id INTEGER NOT NULL REFERENCES newsletter_groups(id),
    subscriber_id INTEGER NOT NULL REFERENCES newsletter_subscribers(id),
    PRIMARY KEY(group_id,subscriber_id)
  )`,
  `CREATE TABLE IF NOT EXISTS newsletter_campaigns (
    id TEXT PRIMARY KEY, post TEXT NOT NULL, subject TEXT NOT NULL, message TEXT NOT NULL,
    language TEXT NOT NULL, created_at INTEGER NOT NULL, status TEXT NOT NULL
         CHECK(status IN ('preparing','complete','partial','failed','uncertain')),
    requested INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS newsletter_deliveries (
    campaign_id TEXT NOT NULL REFERENCES newsletter_campaigns(id),
    post TEXT NOT NULL, subscriber_id INTEGER NOT NULL REFERENCES newsletter_subscribers(id),
    status TEXT NOT NULL CHECK(status IN ('reserved','accepted','delivered','delayed','bounced','complained','failed','uncertain','skipped')),
    provider_id TEXT UNIQUE, detail TEXT, updated_at INTEGER NOT NULL,
    PRIMARY KEY(campaign_id,subscriber_id)
  )`,
  // Only explicit provider rejections / skipped recipients are eligible for a later send.
  // Unknown outcomes and in-flight requests are deliberately blocked.
  "CREATE UNIQUE INDEX IF NOT EXISTS newsletter_once_per_post ON newsletter_deliveries(post,subscriber_id) WHERE status NOT IN ('failed','skipped')",
  "CREATE INDEX IF NOT EXISTS newsletter_delivery_campaign ON newsletter_deliveries(campaign_id,status)"
];
