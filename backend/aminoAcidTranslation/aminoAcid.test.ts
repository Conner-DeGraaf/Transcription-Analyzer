import { describe, it, expect } from 'vitest';
import { translateMRNA } from './aminoAcid';

describe('mRNA translation', () => {
    it.each([
        ['UUU', 'F'], ['UUC', 'F'], ['UUA', 'L'], ['UUG', 'L'],
        ['UCU', 'S'], ['UCC', 'S'], ['UCA', 'S'], ['UCG', 'S'],
        ['UAU', 'Y'], ['UAC', 'Y'], ['UAA', ''], ['UAG', ''],
        ['UGU', 'C'], ['UGC', 'C'], ['UGA', ''], ['UGG', 'W'],

        ['CUU', 'L'], ['CUC', 'L'], ['CUA', 'L'], ['CUG', 'L'],
        ['CCU', 'P'], ['CCC', 'P'], ['CCA', 'P'], ['CCG', 'P'],
        ['CAU', 'H'], ['CAC', 'H'], ['CAA', 'Q'], ['CAG', 'Q'],
        ['CGU', 'R'], ['CGC', 'R'], ['CGA', 'R'], ['CGG', 'R'],

        ['AUU', 'I'], ['AUC', 'I'], ['AUA', 'I'], ['AUG', 'M'],
        ['ACU', 'T'], ['ACC', 'T'], ['ACA', 'T'], ['ACG', 'T'],
        ['AAU', 'N'], ['AAC', 'N'], ['AAA', 'K'], ['AAG', 'K'],
        ['AGU', 'S'], ['AGC', 'S'], ['AGA', 'R'], ['AGG', 'R'],

        ['GUU', 'V'], ['GUC', 'V'], ['GUA', 'V'], ['GUG', 'V'],
        ['GCU', 'A'], ['GCC', 'A'], ['GCA', 'A'], ['GCG', 'A'],
        ['GAU', 'D'], ['GAC', 'D'], ['GAA', 'E'], ['GAG', 'E'],
        ['GGU', 'G'], ['GGC', 'G'], ['GGA', 'G'], ['GGG', 'G'],
    ])('translates %s to "%s"', (codon, expected) => {
        expect(translateMRNA(codon)).toBe(expected);
    });
//function already expects AUG to be the first mRNA codon because it is a start codon
    it('Converts mRNA to amino acid sequences.', () => {
        expect(translateMRNA('AUGCUCGUA')).toBe('MLV');
    });
    it('Converts mRNA to amino acid sequences.', () => {
        expect(translateMRNA('AUGGGCCGUUUU')).toBe('MGRF');
    });
    it('Breaks at a stop codon.', () => {
        expect(translateMRNA('AUGAACGGAUAAAUC')).toBe('MNG');
    });
})
// add more test cases, for actual sequences