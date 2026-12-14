# Bhangaha citizen needs survey
Draft only. Neutral civic research; do not use for individual political profiling. No public raw response API. Exports contain aggregate priority statistics only.
## Local setup
From the feature branch, with Node and Wrangler available:
```sh
npx wrangler d1 execute SURVEY_DB --local --file=migrations/survey/0001_initial.sql
npx wrangler d1 execute SURVEY_DB --local --file=migrations/survey/0002_questionnaire_v1.sql
node --test worker/survey/validation.test.mjs
npx wrangler dev
```
Use the local URL shown by Wrangler. Existing blog schema and local portal credentials must also be set up to exercise portal login. Never use remote bindings for exploratory testing. Do not commit .dev.vars.
## Release gates
Review Nepali questionnaire and optional fields; validate Maithili translations before enabling that language; restore omitted service rating and budget modules if approved; test accessibility, navigation, stale branch cleanup, draft expiry, retries, Turnstile, duplicate writes, pause during submission, portal authentication and logout, comment/analytics regressions, D1 limits and backup. Review privacy notice including retention, deletion, operator and third-party verification. Pilot with informed consent; keep test records separate. Do not merge, publish or activate without approval.
## Remote migration
Only after review, execute 0002 on deepakkarn-survey, not BLOG_DB. It registers an unpublished version without opening the survey. Confirm surveys.status=draft and published_at IS NULL. Activation is a separate reviewed operation. No production deployment is performed by this guide.
