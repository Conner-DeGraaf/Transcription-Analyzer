import { describe, it, expect } from 'vitest';
import { parseDNAFromFASTA } from './parse-dna'

describe('parseDNAFromFASTA', () => {
    describe("FR-02", () => {
        it('Should error on empty sequence.', () => {
            expect(() => parseDNAFromFASTA('',"5'->3'")).toThrow();
        });
        
        it('Parses DNA on the line after the header', () => {
            expect(parseDNAFromFASTA('> TESTHEADER\nTAC',"5'->3'")[0].content).toBe("TAC");
        });
        
        it('Parses out the header into the sequence returned', () =>{
            expect(parseDNAFromFASTA('> TESTHEADER\nTAC',"5'->3'")[0].header).toBe("> TESTHEADER");
        })
        it('Handles header content not on the first line.', () => {
            expect(parseDNAFromFASTA('\n\t \n> TESTHEADER\nTAC',"5'->3'")[0].content).toBe("TAC");
            expect(parseDNAFromFASTA('\n \n> TESTHEADER\nAAA',"5'->3'")[0].content).toBe("AAA");
            expect(parseDNAFromFASTA('\n   \n  \n> TESTHEADER\nGGG',"5'->3'")[0].content).toBe("GGG");
        });
        it('Separates multiple sequences into separate results.', () => {
            const seq = parseDNAFromFASTA('> TESTHEADER\nTAC\n> TESTHEADER2\nGAG',"5'->3'");
            expect(seq[0].content).toBe("TAC");
            expect(seq[1].content).toBe("GAG");
            expect(seq[0].header).toBe("> TESTHEADER");
            expect(seq[1].header).toBe("> TESTHEADER2");
        });
        it('Reverses the string on direction 3\'->5\'', () => {
            expect(parseDNAFromFASTA('> TESTHEADER\nTAC',"3'->5'")[0].content).toBe("CAT");
        });
    })
}
);