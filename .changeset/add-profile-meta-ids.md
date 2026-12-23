---
"@everipedia/iq-utils": minor
---

Add `ProfileMetaIds` for the mobile At a glance fields. The `Wiki` schema now keeps these ids, and `validateWiki` checks each value. Entry fields can hold up to `PROFILE_ENTRIES_MAX_LENGTH` (2,000) characters, so ep-api and SOPHIA must accept that length for them. New exports: `ProfileMetaIdsByCategory`, `ProfileMetaValues`, `ProfileEntry`, `PROFILE_ENTRIES_MAX_LENGTH`, `parseProfileEntries` and `getProfileMetaError`.
