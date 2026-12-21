import { describe, expect, it, vi } from "vitest";
import { validateWiki } from "../lib/check-wiki-validity";
import {
	api,
	getInvalidProfileMetaId,
	parseProfileEntries,
	transformAndFilterMetadata,
} from "../lib/wiki-helpers";
import type { Wiki } from "../schema";

const people = [{ id: "people" }];
const orgs = [{ id: "organizations" }];
const meta = (id: string, value: string) => [{ id, value }];
const entries = (n: number) =>
	JSON.stringify(Array.from({ length: n }, (_, i) => ({ name: `N${i}` })));

describe("getInvalidProfileMetaId", () => {
	it("checks text length", () => {
		expect(getInvalidProfileMetaId(meta("full_name", "Dan"), people)).toBe(
			undefined,
		);
		expect(
			getInvalidProfileMetaId(meta("full_name", "x".repeat(101)), people),
		).toBe("full_name");
	});

	it("checks dates", () => {
		const projects = [{ id: "projects-and-protocols" }];
		for (const ok of ["2019", "2019-05", "2024-02-29"]) {
			expect(
				getInvalidProfileMetaId(meta("mainnet_launch", ok), projects),
			).toBe(undefined);
		}
		for (const bad of ["May 2019", "2019-13", "2023-02-29", "19-05"]) {
			expect(
				getInvalidProfileMetaId(meta("mainnet_launch", bad), projects),
			).toBe("mainnet_launch");
		}
	});

	it("checks entries", () => {
		const ok = JSON.stringify([
			{ name: "Brendan Blumer", role: "CEO", wiki: "brendan-blumer" },
			{ name: "No Wiki Person" },
		]);
		expect(getInvalidProfileMetaId(meta("key_people", ok), orgs)).toBe(
			undefined,
		);
		expect(getInvalidProfileMetaId(meta("key_people", entries(10)), orgs)).toBe(
			undefined,
		);
		for (const bad of [
			"not json",
			"{}",
			entries(11),
			JSON.stringify([{ name: "" }]),
			JSON.stringify([{ name: "A", role: "r".repeat(61) }]),
			JSON.stringify([{ name: "A", wiki: "Not A Slug" }]),
		]) {
			expect(getInvalidProfileMetaId(meta("key_people", bad), orgs)).toBe(
				"key_people",
			);
		}
	});

	it("rejects an id from another category", () => {
		expect(getInvalidProfileMetaId(meta("full_name", "Dan"), orgs)).toBe(
			"full_name",
		);
	});

	it("ignores empty values and non-profile ids", () => {
		expect(getInvalidProfileMetaId(meta("full_name", ""), orgs)).toBe(
			undefined,
		);
		expect(getInvalidProfileMetaId(meta("website", "x"), orgs)).toBe(undefined);
	});
});

describe("parseProfileEntries", () => {
	it("returns entries, or an empty array for a bad value", () => {
		expect(parseProfileEntries('[{"name":"EOSIO"}]')).toEqual([
			{ name: "EOSIO" },
		]);
		expect(parseProfileEntries("oops")).toEqual([]);
		expect(parseProfileEntries(undefined)).toEqual([]);
	});
});

describe("transformAndFilterMetadata", () => {
	it("keeps profile ids and drops unknown ids", async () => {
		vi.spyOn(api, "post").mockResolvedValue({
			data: { data: { explorers: [] } },
		});
		const result = await transformAndFilterMetadata([
			{ id: "full_name", value: "Dan" },
			{ id: "made_up_field", value: "x" },
		]);
		expect(result).toEqual([{ id: "full_name", value: "Dan" }]);
	});
});

describe("validateWiki", () => {
	const wiki = (metadata: { id: string; value: string }[]) =>
		({
			title: "Dan Larimer",
			content: "word ".repeat(100),
			images: [{ id: "x", type: "image/png" }],
			categories: [{ id: "people", title: "People" }],
			tags: [],
			summary: "",
			metadata: [
				{ id: "references", value: '[{"description":"a"}]' },
				...metadata,
			],
		}) as unknown as Wiki;

	it("passes valid profile fields and fails a bad one", () => {
		expect(validateWiki(wiki(meta("full_name", "Daniel Larimer")))).toEqual({
			isValid: true,
		});
		expect(validateWiki(wiki(meta("key_people", "[]"))).isValid).toBe(false);
	});
});
