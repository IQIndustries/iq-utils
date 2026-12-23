export const WIKI_SUMMARY_MAX_LENGTH = 255;
export const WIKI_CONTENT_MIN_WORDS = 100;
export const WIKI_TITLE_MAX_LENGTH = 60;
export const MEDIA_UPLOAD_PENDING_SUFFIX = "default";
export const MAX_MEDIA_COUNT = 25;
// ep-api and SOPHIA must accept entry fields up to this length, not the usual 254.
export const PROFILE_ENTRIES_MAX_LENGTH = 2000;
export const IPFS_HASH_LENGTH = 46;
export const EditorContentOverride = "%OVERRIDE@EDITOR@MARKDOWN%";
export const CreateNewWikiSlug = "/*CREATE+NEW+WIKI*/";

export const MIN_CONTENT_WORD_COUNT = 10;
export const GOOD_CONTENT_WORD_COUNT = 500;
export const IDEAL_CONTENT_WORD_COUNT = 1500;

export const CONTENT_SCORE_WEIGHT = 0.8;
export const INTERNAL_LINKS_SCORE_WEIGHT = 0.5;
export const CITATIONS_SCORE_WEIGHT = 0.5;
export const MEDIA_SCORE_WEIGHT = 0.3;
export const TAGS_SCORE_WEIGHT = 0.3;
export const SUMMARY_SCORE_WEIGHT = 0.5;
export const SOCIAL_SCORE_WEIGHT = 0.5;

export const IDEAL_INTERNAL_LINKS_COUNT = 10;
export const IDEAL_CITATIONS_COUNT = 10;
export const IDEAL_MEDIA_COUNT = 5;
export const IDEAL_TAGS_COUNT = 3;
export const IDEAL_SUMMARY_LENGTH = 100;
export const IDEAL_SOCIAL_MEDIA_COUNT = 4;

export const WHITELISTED_DOMAINS = [
	"youtube.com/watch",
	"youtu.be",
	"vimeo.com",
	"alpha.everipedia.org/wiki",
	"beta.everipedia.org/wiki",
	"iq.wiki/wiki",
	"ipfs.everipedia.org/ipfs",
];

export const WHITELISTED_LINK_NAMES = ["YOUTUBE@VID", "DUNE@EMBED"];
