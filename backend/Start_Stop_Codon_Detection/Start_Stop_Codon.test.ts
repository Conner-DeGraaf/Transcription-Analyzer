import { describe, it, expect } from "vitest";
import { detectStartStop, findCodingRegions } from "./Start_Stop_Codon";


//unit test for detectStartStop

describe("detectStartStop", () => {

    it("should find a start and stop codon", () => {
        const result = detectStartStop("AUGGCUUAA");

        expect(result).toEqual({
            start: 0,
            stop: 6
        });
    });

    it("should find a start codon after other nucleotides", () => {
        const result = detectStartStop("CCCAUGGCUUAA");

        expect(result).toEqual({
            start: 3,
            stop: 9
        });
    });

    it("should recognize UAG as a stop codon", () => {
        const result = detectStartStop("AUGGCUUAG");

        expect(result).toEqual({
            start: 0,
            stop: 6
        });
    });

    it("should recognize UGA as a stop codon", () => {
        const result = detectStartStop("AUGGCUUGA");

        expect(result).toEqual({
            start: 0,
            stop: 6
        });
    });

    it("should throw an error when no start codon exists", () => {
        expect(() => detectStartStop("GGCGCC"))
            .toThrow("No start codon (AUG) found.");
    });

    it("should throw an error when no stop codon exists", () => {
        expect(() => detectStartStop("AUGGCUACC"))
            .toThrow("No stop codon found after the start codon.");
    });

    it("should ignore stop codons that are out of frame", () => {
        const result = detectStartStop("AUGCUUAAGGCUUAA");

        expect(result).toEqual({
            start: 0,
            stop: 12
        });
    });

});


//unit test for findCodingRegions
describe("findCodingRegions", () => {

    it("should find one coding region", () => {
        const result = findCodingRegions("AUGGCUUAA");

        expect(result).toEqual([
            "AUGGCUUAA"
        ]);
    });

    it("should find multiple coding regions", () => {
        const result = findCodingRegions(
            "AUGGCUUAAAUGUUUUGA"
        );

        expect(result).toEqual([
            "AUGGCUUAA",
            "AUGUUUUGA"
        ]);
    });
});