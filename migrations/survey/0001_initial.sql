PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS surveys(id TEXT PRIMARY KEY NOT NULL,slug TEXT NOT NULL UNIQUE,title TEXT NOT NULL,description TEXT,status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','paused','closed')),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS survey_versions(id TEXT PRIMARY KEY NOT NULL,survey_id TEXT NOT NULL REFERENCES surveys(id),version_number INTEGER NOT NULL CHECK(version_number>0),schema_json TEXT NOT NULL CHECK(json_valid(schema_json)),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,published_at TEXT,UNIQUE(survey_id,version_number));
CREATE TABLE IF NOT EXISTS survey_responses(id TEXT PRIMARY KEY NOT NULL,survey_version_id TEXT NOT NULL REFERENCES survey_versions(id),language TEXT NOT NULL CHECK(language IN ('ne','mai')),ward INTEGER CHECK(ward BETWEEN 1 AND 9),answers_json TEXT NOT NULL CHECK(json_valid(answers_json)),consent_version TEXT NOT NULL,submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,is_test INTEGER NOT NULL DEFAULT 0 CHECK(is_test IN (0,1)));
CREATE INDEX IF NOT EXISTS idx_responses_version ON survey_responses(survey_version_id);
CREATE INDEX IF NOT EXISTS idx_responses_ward ON survey_responses(ward);
CREATE INDEX IF NOT EXISTS idx_responses_submitted ON survey_responses(submitted_at);
INSERT INTO surveys(id,slug,title,description,status) VALUES('bhangaha-citizen-survey','bhangaha','हाम्रो भंगाहा, हाम्रो प्राथमिकता','Bhangaha Citizen Needs and Aspirations Survey','draft') ON CONFLICT(id) DO NOTHING;
