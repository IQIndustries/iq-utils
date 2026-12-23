import { z } from "zod";

import {
	MAX_MEDIA_COUNT,
	PROFILE_ENTRIES_MAX_LENGTH,
	WIKI_CONTENT_MIN_WORDS,
	WIKI_SUMMARY_MAX_LENGTH,
	WIKI_TITLE_MAX_LENGTH,
} from "../data/constants";
import {
	getProfileMetaError,
	transformAndFilterMetadata,
	containsOnlyVerifiedLinks,
	hasAtLeastOneReference,
	hasMinimumWordCount,
	isEventWikiValid,
	isMediaContentAndCountValid,
	transformAndFilterTags,
} from "../lib/wiki-helpers";

/**
 * ========================
 * ===== Enum Schemas =====
 * ========================
 */
export const MediaType = z.enum(["GALLERY", "ICON"]);
export type MediaType = z.infer<typeof MediaType>;

export const MediaSource = z.enum(["IPFS_IMG", "VIMEO", "YOUTUBE", "IPFS_VID"]);
export type MediaSource = z.infer<typeof MediaSource>;

export const CommonMetaIds = z.enum([
	"references",
	"website",
	"contract_url",
	"location",
	"email_url",
	"facebook_profile",
	"instagram_profile",
	"twitter_profile",
	"linkedin_profile",
	"youtube_profile",
	"discord_profile",
	"reddit_profile",
	"telegram_profile",
	"github_profile",
	"coinmarketcap_url",
	"coingecko_profile",
	"opensea_profile",
	"medium_profile",
	"mirror_profile",
	"tiktok_profile",
	"explorer_injective_profile",
	"rootdata_profile",
]);
export type CommonMetaIds = z.infer<typeof CommonMetaIds>;

// Kept apart from CommonMetaIds: getSocialsCount counts every CommonMetaIds field as a social link.
export const ProfileMetaIds = z.enum([
	"full_name",
	"nationality",
	"education",
	"current_roles",
	"founded_organizations",
	"mainnet_launch",
	"developed_by",
	"governance",
	"total_funding",
	"organization_type",
	"key_people",
	"main_products",
	"issuer",
	"token_standard",
	"organizer",
]);
export type ProfileMetaIds = z.infer<typeof ProfileMetaIds>;

export const EditSpecificMetaIds = z.enum(["previous_cid", "commit-message"]);
export type EditSpecificMetaIds = z.infer<typeof EditSpecificMetaIds>;

export const ValidatorCodes = z.enum([
	"VALID_WIKI",
	"ID_ERROR",
	"LANGUAGE_ERROR",
	"USER_ERROR",
	"WORD_COUNT_ERROR",
	"CATEGORY_ERROR",
	"SUMMARY_ERROR",
	"IMAGE_ERROR",
	"TAG_ERROR",
	"EXTERNAL_URL_ERROR",
	"METADATA_ERROR",
	"MEDIA_ERROR",
	"GLOBAL_RATE_LIMIT",
	"LINKED_WIKIS",
	"EVENTS_ERROR",
]);
export type ValidatorCodes = z.infer<typeof ValidatorCodes>;

export const LanguagesISO = z.enum(["en", "es", "zh", "ko"]);
export type LanguagesISO = z.infer<typeof LanguagesISO>;

export const LinkedWikiKey = z.enum(["founders", "blockchains", "speakers"]);
export type LinkedWikiKey = z.infer<typeof LinkedWikiKey>;

export const EventType = z.enum(["CREATED", "DEFAULT", "MULTIDATE"]);
export type EventType = z.infer<typeof EventType>;

export const Tag = z.enum([
	// Other Tags
	"AI",
	"Artists",
	"Blockchains",
	"Collections",
	"Collectors",
	"Developers",
	"Entertainment",
	"Forum",
	"Founders",
	"Games",
	"Glossary",
	"Marketplaces",
	"Memecoins",
	"PeopleInDeFi",
	"Protocols",
	"Regulations",
	"Speakers",
	"Stablecoins",
	// People & Teams
	"Founder",
	"Developer",
	"Investor",
	"Researcher",
	"Artist",
	"Speaker",
	"Influencer",
	"Advisor",
	// Projects & Protocols
	"Layer1",
	"Layer2",
	"Layer3",
	"DeFi",
	"Infrastructure",
	"Oracle",
	"Bridge",
	"Privacy",
	"Gaming",
	"AIPlatform",
	"AIAgent",
	"AIInfrastructure",
	"Identity",
	"RWA",
	"Payments",
	// Organizations
	"Government",
	"Venture",
	"Organizations",
	"DAO",
	"ResearchLab",
	"Launchpad",
	"Media",
	"DataPlatform",
	// Cryptoassets
	"Coin",
	"Token",
	"Stablecoin",
	"Memecoin",
	"NFT",
	"GovernanceToken",
	"UtilityToken",
	"AIToken",
	// Exchanges & Marketplaces
	"CEXes",
	"DEXes",
	"CEX",
	"DEX",
	"NFTMarketplace",
	"PredictionMarket",
	"AIMarketplace",
	// Events
	"Conference",
	"Events",
	"Festival",
	"Hackathon",
	"Online",
	"Workshop",
	// Universal Ecosystem Tags
	"BinanceSmartChain",
	"Ethereum",
	"Polkadot",
	"Polygon",
	"Solana",
	"Bitcoin",
	"BNBChain",
	"Avalanche",
	"Cosmos",
	"Base",
	"Arbitrum",
	"Optimism",
]);
export type Tag = z.infer<typeof Tag>;

export const Category = z.enum([
	"people",
	"projects-and-protocols",
	"organizations",
	"cryptoassets",
	"exchanges-and-marketplaces",
	"events",
]);
export type Category = z.infer<typeof Category>;

// Readers show only these ids per category. Validation does not enforce it,
// so a field left over from a category change never blocks publishing.
export const ProfileMetaIdsByCategory: Record<Category, ProfileMetaIds[]> = {
	people: [
		"full_name",
		"nationality",
		"education",
		"current_roles",
		"founded_organizations",
	],
	"projects-and-protocols": [
		"mainnet_launch",
		"developed_by",
		"governance",
		"total_funding",
	],
	organizations: ["organization_type", "key_people", "main_products"],
	cryptoassets: ["issuer", "token_standard"],
	"exchanges-and-marketplaces": ["main_products"],
	events: ["organizer"],
};

// Same rule as ep-api checkId: a lowercase slug of at most 60 characters.
const WikiId = z
	.string({ invalid_type_error: "wiki must be a string" })
	.max(60, "wiki must be at most 60 characters")
	.regex(
		/^[a-z0-9]+(-[a-z0-9]+)*$/,
		"wiki must be a lowercase wiki id, such as dan-larimer",
	);

// SOPHIA's drafting schemas use null for "none", and a cleared input sends "",
// so both count as missing.
const optionalEntryValue = <T extends z.ZodTypeAny>(schema: T) =>
	z.preprocess(
		(value) =>
			value === null || (typeof value === "string" && value.trim() === "")
				? undefined
				: value,
		schema.optional(),
	);

export const ProfileEntry = z.object(
	{
		name: z
			.string({
				required_error: "name is required",
				invalid_type_error: "name must be a string",
			})
			.trim()
			.min(1, "name must not be blank")
			.max(100, "name must be at most 100 characters"),
		role: optionalEntryValue(
			z
				.string({ invalid_type_error: "role must be a string" })
				.trim()
				.max(60, "role must be at most 60 characters"),
		),
		wiki: optionalEntryValue(WikiId),
	},
	{ invalid_type_error: "must be an object with a name" },
);
export type ProfileEntry = z.infer<typeof ProfileEntry>;

const isRealDate = (value: string) => {
	const [year, month = 1, day = 1] = value.split("-").map(Number);
	const date = new Date(Date.UTC(year, month - 1, day));
	return (
		date.getUTCFullYear() === year &&
		date.getUTCMonth() === month - 1 &&
		date.getUTCDate() === day
	);
};

const profileString = () =>
	z.string({ invalid_type_error: "must be a string" });

const profileText = (max: number) =>
	profileString()
		.trim()
		.min(1, "must not be blank")
		.max(max, `must be at most ${max} characters`);

const profileDate = profileString()
	.regex(/^\d{4}(-\d{2}(-\d{2})?)?$/, "must be YYYY, YYYY-MM or YYYY-MM-DD")
	.refine(isRealDate, "must be a real date");

/** A JSON array of entries, stored as a string like references. */
export const profileEntries = (max = Number.POSITIVE_INFINITY) =>
	profileString()
		.max(
			PROFILE_ENTRIES_MAX_LENGTH,
			`must be at most ${PROFILE_ENTRIES_MAX_LENGTH} characters`,
		)
		.transform((value, ctx) => {
			try {
				return JSON.parse(value) as unknown;
			} catch {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: "must be a JSON array",
				});
				return z.NEVER;
			}
		})
		.pipe(
			z
				.array(ProfileEntry, { invalid_type_error: "must be a JSON array" })
				.max(max, `must have at most ${max} entries`),
		);

export const ProfileMetaValues: Record<ProfileMetaIds, z.ZodTypeAny> = {
	full_name: profileText(100),
	nationality: profileText(100),
	education: profileText(254),
	current_roles: profileEntries(10),
	founded_organizations: profileEntries(20),
	mainnet_launch: profileDate,
	developed_by: profileEntries(10),
	governance: profileText(100),
	total_funding: profileText(100),
	organization_type: profileText(60),
	key_people: profileEntries(10),
	main_products: profileEntries(10),
	issuer: profileEntries(3),
	token_standard: profileText(100),
	organizer: profileEntries(5),
};

/**
 * ==============================
 * ===== Supporting Schemas =====
 * ==============================
 */

export const ProfileLinks = z.object({
	twitter: z.string().nullable(),
	website: z.string().nullable(),
	instagram: z.string().nullable(),
});
export type ProfileLinks = z.infer<typeof ProfileLinks>;

export const ProfileData = z.object({
	id: z.string().nullable(),
	username: z.string().nullable(),
	bio: z.string().nullable(),
	links: z.array(ProfileLinks).nullable(),
	banner: z.string().nullable(),
	avatar: z.string().nullable(),
});
export type ProfileData = z.infer<typeof ProfileData>;

export const Image = z.object({
	id: z.string(),
	type: z.string(),
});
export type Image = z.infer<typeof Image>;

export const Media = z.object({
	id: z.string(),
	size: z.union([z.string(), z.number()]).nullish(),
	name: z.string().nullish(),
	type: MediaType.nullish(),
	caption: z.string().nullish(),
	thumbnail: z.string().nullish(),
	source: MediaSource,
});
export type Media = z.infer<typeof Media>;

const MetaData = z.object({
	id: z.string(),
	value: z.any(),
});
export type MetaData = z.infer<typeof MetaData>;

export const BaseCategory = z.object({
	id: Category,
	title: z.string(),
});
export type BaseCategory = z.infer<typeof BaseCategory>;

export const BaseEvents = z.object({
	id: z.string().nullish(),
	date: z.string().nullable(),
	title: z.string().nullish(),
	type: EventType.nullish(),
	description: z.string().nullish(),
	link: z.string().nullish(),
	multiDateStart: z.string().nullish(),
	multiDateEnd: z.string().nullish(),
	continent: z.string().nullish(),
	country: z.string().nullish(),
	action: z.enum(["DELETE", "EDIT", "CREATE"]).nullish(),
});
export type BaseEvents = z.infer<typeof BaseEvents>;

/**
 * ========================
 * ===== Core Schemas =====
 * ========================
 */

export const Wiki = z
	.object({
		id: z.string(),
		title: z
			.string()
			.min(1, "Add a Title at the top for this Wiki to continue")
			.max(
				WIKI_TITLE_MAX_LENGTH,
				`Title should be less than ${WIKI_TITLE_MAX_LENGTH} characters`,
			),
		content: z
			.string()
			.min(1, "Add a Content section to continue")
			.refine(
				hasMinimumWordCount,
				`Add a minimum of ${WIKI_CONTENT_MIN_WORDS} words in the content section to continue`,
			)
			.refine(
				containsOnlyVerifiedLinks,
				"Please remove all external links from the content",
			),
		summary: z
			.string()
			.max(
				WIKI_SUMMARY_MAX_LENGTH,
				`Summary exceeds maximum limit of ${WIKI_SUMMARY_MAX_LENGTH}`,
			),
		images: z
			.array(Image)
			.min(1, "Add a main image on the right column to continue"),
		categories: z.array(BaseCategory).min(1, "Add one category to continue"),
		tags: z
			.array(z.object({ id: z.string() }))
			.transform(transformAndFilterTags),
		media: z
			.array(Media)
			.max(MAX_MEDIA_COUNT)
			.refine(isMediaContentAndCountValid, "Media is invalid")
			.optional(),
		metadata: z
			.array(MetaData)
			.refine(hasAtLeastOneReference, "Please add at least one citation")
			.superRefine((metadata, ctx) => {
				const error = getProfileMetaError(metadata);
				if (error) {
					ctx.addIssue({ code: z.ZodIssueCode.custom, message: error.message });
				}
			})
			.transform(transformAndFilterMetadata),
		events: z.array(BaseEvents).nullish(),
		user: z.object({ id: z.string() }),
		author: z.object({ id: z.string() }),
		operator: z.object({ id: z.string() }).optional(),
		language: LanguagesISO.default(LanguagesISO.Enum.en),
		version: z.number().default(1),
		linkedWikis: z
			.object({
				[LinkedWikiKey.Enum.blockchains]: z
					.array(z.string())
					.nullish()
					.default([]),
				[LinkedWikiKey.Enum.founders]: z
					.array(z.string())
					.nullish()
					.default([]),
				[LinkedWikiKey.Enum.speakers]: z
					.array(z.string())
					.nullish()
					.default([]),
			})
			.nullish()
			.default({
				[LinkedWikiKey.Enum.blockchains]: [],
				[LinkedWikiKey.Enum.founders]: [],
				[LinkedWikiKey.Enum.speakers]: [],
			})
			.transform((val) => ({
				[LinkedWikiKey.Enum.blockchains]:
					val?.[LinkedWikiKey.Enum.blockchains] ?? [],
				[LinkedWikiKey.Enum.founders]: val?.[LinkedWikiKey.Enum.founders] ?? [],
				[LinkedWikiKey.Enum.speakers]: val?.[LinkedWikiKey.Enum.speakers] ?? [],
			})),
	})
	.refine(
		(arg) =>
			isEventWikiValid(
				arg as {
					tags: { id: string }[];
					metadata: { id: string; value: string }[];
					events: unknown[];
				},
			),
		{
			message:
				"Event wikis must have an event link citation and at least one event date",
			path: ["events"],
		},
	);
export type Wiki = z.infer<typeof Wiki>;

export const Reference = z.object({
	id: z.string(),
	description: z.string(),
	timestamp: z.number(),
	url: z.string(),
});
export type Reference = z.infer<typeof Reference>;
