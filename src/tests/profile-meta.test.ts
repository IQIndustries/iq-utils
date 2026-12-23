import { beforeEach, describe, expect, it, vi } from "vitest";
import { PROFILE_ENTRIES_MAX_LENGTH } from "../data/constants";
import { validateWiki } from "../lib/check-wiki-validity";
import {
	api,
	getProfileMetaError,
	parseProfileEntries,
	transformAndFilterMetadata,
} from "../lib/wiki-helpers";
import { Wiki } from "../schema";

const meta = (id: string, value: string) => [{ id, value }];
const error = (id: string, value: string) =>
	getProfileMetaError(meta(id, value))?.message;
const entries = (n: number) =>
	JSON.stringify(Array.from({ length: n }, (_, i) => ({ name: `N${i}` })));

beforeEach(() => {
	vi.spyOn(api, "post").mockResolvedValue({
		data: { data: { explorers: [] } },
	});
});

describe("getProfileMetaError", () => {
	it("checks text", () => {
		expect(error("full_name", "Dan")).toBe(undefined);
		expect(error("full_name", "x".repeat(101))).toBe(
			"full_name: must be at most 100 characters",
		);
		expect(error("full_name", "   ")).toBe("full_name: must not be blank");
	});

	it("checks dates", () => {
		for (const ok of ["2019", "2019-05", "2024-02-29"]) {
			expect(error("mainnet_launch", ok)).toBe(undefined);
		}
		for (const bad of ["May 2019", "2019-13", "2023-02-29", "19-05"]) {
			expect(error("mainnet_launch", bad)).toMatch(/^mainnet_launch: /);
		}
		expect(error("mainnet_launch", "2023-02-29")).toBe(
			"mainnet_launch: must be a real date",
		);
	});

	it("checks entries", () => {
		const ok = JSON.stringify([
			{ name: "Brendan Blumer", role: "CEO", wiki: "brendan-blumer" },
			{ name: "No Wiki Person" },
		]);
		expect(error("key_people", ok)).toBe(undefined);
		expect(error("key_people", entries(10))).toBe(undefined);
		for (const bad of [
			"not json",
			"{}",
			JSON.stringify([{ name: "" }]),
			JSON.stringify([{ name: "   " }]),
			JSON.stringify([{ name: "A", role: "r".repeat(61) }]),
		]) {
			expect(error("key_people", bad)).toMatch(/^key_people: /);
		}
	});

	it("says what is wrong", () => {
		expect(error("key_people", entries(11))).toBe(
			"key_people: must have at most 10 entries",
		);
		expect(error("key_people", "not json")).toBe(
			"key_people: must be a JSON array",
		);
		const badWiki = [{ name: "A" }, { name: "B", wiki: "Not A Slug" }];
		expect(error("key_people", JSON.stringify(badWiki))).toBe(
			"key_people: entry 2: wiki must be a lowercase wiki id, such as dan-larimer",
		);
	});

	it("treats a null role or wiki as missing", () => {
		const value = JSON.stringify([{ name: "A", role: "CEO", wiki: null }]);
		expect(error("key_people", value)).toBe(undefined);
		expect(parseProfileEntries(value)).toEqual([{ name: "A", role: "CEO" }]);
	});

	it("treats an empty role or wiki as missing", () => {
		const value = JSON.stringify([{ name: "A", role: "  ", wiki: "" }]);
		expect(error("key_people", value)).toBe(undefined);
		expect(parseProfileEntries(value)).toEqual([{ name: "A" }]);
	});

	it("names the entry field that is missing or not a string", () => {
		expect(error("key_people", JSON.stringify([{ role: "CEO" }]))).toBe(
			"key_people: entry 1: name is required",
		);
		expect(error("key_people", JSON.stringify([{ name: 5 }]))).toBe(
			"key_people: entry 1: name must be a string",
		);
		expect(error("key_people", JSON.stringify([{ name: "A", role: 5 }]))).toBe(
			"key_people: entry 1: role must be a string",
		);
		expect(error("key_people", JSON.stringify([{ name: "A", wiki: 5 }]))).toBe(
			"key_people: entry 1: wiki must be a string",
		);
	});

	it("rejects entries longer than PROFILE_ENTRIES_MAX_LENGTH", () => {
		const full = {
			name: "n".repeat(100),
			role: "r".repeat(60),
			wiki: "w".repeat(60),
		};
		const value = JSON.stringify(Array(10).fill(full));
		expect(value.length).toBeGreaterThan(PROFILE_ENTRIES_MAX_LENGTH);
		expect(error("key_people", value)).toBe(
			`key_people: must be at most ${PROFILE_ENTRIES_MAX_LENGTH} characters`,
		);
	});

	it("ignores empty values and non-profile ids", () => {
		expect(error("full_name", "")).toBe(undefined);
		expect(error("website", "x")).toBe(undefined);
	});
});

describe("parseProfileEntries", () => {
	it("returns entries, or an empty array for a bad value", () => {
		expect(parseProfileEntries('[{"name":" EOSIO "}]')).toEqual([
			{ name: "EOSIO" },
		]);
		expect(parseProfileEntries("oops")).toEqual([]);
		expect(parseProfileEntries(undefined)).toEqual([]);
	});
});

describe("transformAndFilterMetadata", () => {
	it("keeps profile ids and drops unknown ids", async () => {
		const result = await transformAndFilterMetadata([
			{ id: "full_name", value: "Dan" },
			{ id: "made_up_field", value: "x" },
		]);
		expect(result).toEqual([{ id: "full_name", value: "Dan" }]);
	});
});

const wiki = (metadata: { id: string; value: string }[]) => ({
	id: "dan-larimer",
	title: "Dan Larimer",
	content: "word ".repeat(100),
	summary: "",
	images: [{ id: "x", type: "image/png" }],
	categories: [{ id: "people", title: "People" }],
	tags: [],
	user: { id: "0x0" },
	author: { id: "0x0" },
	metadata: [{ id: "references", value: '[{"description":"a"}]' }, ...metadata],
});
const asWiki = (value: ReturnType<typeof wiki>) => value as unknown as Wiki;

describe("validateWiki", () => {
	it("passes valid profile fields and fails with the reason", () => {
		expect(validateWiki(asWiki(wiki(meta("full_name", "Dan"))))).toEqual({
			isValid: true,
		});
		expect(validateWiki(asWiki(wiki(meta("key_people", "not json"))))).toEqual({
			isValid: false,
			error: "key_people: must be a JSON array",
		});
	});

	it("does not block a field left over from another category", () => {
		expect(validateWiki(asWiki(wiki(meta("key_people", "[]"))))).toEqual({
			isValid: true,
		});
	});
});

describe("Wiki schema", () => {
	it("agrees with validateWiki on profile values", async () => {
		const ok = await Wiki.safeParseAsync(wiki(meta("full_name", "Dan")));
		expect(ok.success).toBe(true);
		const bad = await Wiki.safeParseAsync(wiki(meta("key_people", "not json")));
		expect(bad.success).toBe(false);
		expect(bad.error?.issues[0].message).toBe(
			"key_people: must be a JSON array",
		);
	});
});
