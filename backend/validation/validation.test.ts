
import { describe, expect, it } from 'vitest';
import { isNotValidDNASequence, isNotValidFastaFormat } from './validation';

const VALID_FASTA = '>sample\nACGT';

/**
 * Builds a fake Multer upload
 */
function fastaFile(originalname: string, contents = VALID_FASTA): Express.Multer.File {
    return {
        originalname,
        buffer: Buffer.from(contents),
    } as Express.Multer.File;
}

describe('isNotValidFastaFormat', () => {
    describe('FR-05', () => {
        it.each([
            { filename: 'sequence.fasta' },
            { filename: 'sequence.fa' },
            { filename: 'sequence.fna' },
            { filename: 'sequence.ffn' },
            { filename: 'sequence.fas' },
            { filename: 'SEQUENCE.FA' },
            { filename: 'my.genome.v2.fa' },
        ])('Should accept the filename $filename', ({ filename }) => {
            expect(isNotValidFastaFormat(fastaFile(filename))).toBe(false);
        });

        it('Should reject a missing file', () => {
            expect(isNotValidFastaFormat()).toBe(true);
        });
    });

    describe('FR-06 + FR-07', () => {
        it.each([
            { name: 'content with no header', contents: 'ACGT' },
            { name: 'sequence before the first header', contents: 'ACGT\n>one\nTGCA' },
            { name: 'empty content', contents: '' },
            { name: 'whitespace-only content', contents: '  \n\n \t' },
        ])('Should reject $name', ({ contents }) => {
            expect(isNotValidFastaFormat(fastaFile('sequence.fa', contents))).toBe(true);
        });

        it.each([
            { name: 'two records', contents: '>one\nACGT\n>two\nTGCA' },
            { name: 'three records', contents: '>one\nACGT\n>two\nTGCA\n>three\nCTAG' },
        ])('Should accept multiple headers with nonempty sequence data ($name)', ({ contents }) => {
            expect(isNotValidFastaFormat(fastaFile('sequence.fa', contents))).toBe(false);
        });
    });

    describe('FR-08', () => {
        it.each([
            { filename: 'sequence.txt' },
            { filename: 'sequence.png' },
            { filename: 'sequence.fastaa' },
            { filename: 'sequence.f' },
            { filename: 'sequence' },
            { filename: 'sequence.fa.txt' },
            { filename: '' },
        ])('Should reject the unsupported filename "$filename"', ({ filename }) => {
            expect(isNotValidFastaFormat(fastaFile(filename))).toBe(true);
        });

        it.each([
            { name: 'a header followed only by whitespace', contents: '>one\n \n' },
            { name: 'an empty last record', contents: '>one\nACGT\n>two\n' },
            { name: 'an empty last of three records', contents: '>one\nACGT\n>two\nTGCA\n>three\n' },
            { name: 'an empty first record', contents: '>one\n>two\nACGT' },
        ])('Should reject the file when any header lacks sequence data ($name)', ({ contents }) => {
            expect(isNotValidFastaFormat(fastaFile('sequence.fa', contents))).toBe(true);
        });
    });

    describe('Tolerated formatting', () => {
        it.each([
            { name: 'a sequence wrapped over several lines', contents: '>one\nAC\nGT' },
            { name: 'a header with a description', contents: '>one some description\nACGT' },
            { name: 'CRLF line endings', contents: '>one\r\nACGT\r\n>two\r\nTGCA\r\n' },
            { name: 'blank lines between records', contents: '>one\nACGT\n\n\n>two\nTGCA' },
            { name: 'leading blank lines', contents: '\n\n>one\nACGT' },
            { name: 'a byte order mark', contents: '\uFEFF>one\nACGT' },
        ])('Should accept $name', ({ contents }) => {
            expect(isNotValidFastaFormat(fastaFile('sequence.fa', contents))).toBe(false);
        });

        it('Should not check the bases themselves (that is isNotValidDNASequence)', () => {
            expect(isNotValidFastaFormat(fastaFile('sequence.fa', '>one\nNNNN'))).toBe(false);
        });
    });
});

describe('isNotValidDNASequence', () => {
    describe('FR-10', () => {
        it.each([
            { name: 'an empty string', input: '' },
            { name: 'only whitespace', input: '   \n\t' },
            { name: 'a header with no sequence', input: '>a\n' },
            { name: 'several headers and no sequences', input: '>a\n>b\n' },
        ])('Should reject $name', ({ input }) => {
            expect(isNotValidDNASequence(input)).toBe(true);
        });
    });

    describe('FR-11', () => {
        it.each([
            { name: 'uppercase', input: 'ACGTAC' },
            { name: 'lowercase', input: 'acgtac' },
            { name: 'mixed case', input: 'AcGtAc' },
            { name: 'a newline between bases', input: 'ACG\nTAC' },
            { name: 'spaces and tabs between bases', input: 'ACG \t\t\nT\n \tTC AGT' },
            { name: 'CRLF line endings', input: '>a\r\nACG\r\nTAC\r\n' },
            { name: 'position markers', input: 'AC[12]G' },
            { name: 'a length that is not a multiple of 3', input: 'ACGT' },
            { name: 'several records of any length', input: '>a\nAC\n>b\nGTAC' },
            { name: 'wrapped lines', input: '>a\nAC\nGT' },
        ])('Should accept $name', ({ input }) => {
            expect(isNotValidDNASequence(input)).toBe(false);
        });

        it.each([
            { name: 'N', input: 'ACGNAC' },
            { name: 'digits', input: 'ACG123' },
            { name: 'the RNA base U', input: 'ACGUAC' },
            { name: 'punctuation', input: 'ACG-AC' },
        ])('Should reject non-DNA characters ($name)', ({ input }) => {
            expect(isNotValidDNASequence(input)).toBe(true);
        });

        describe('FR-34', () => {
            // Length Check
            it.each([
                ['1 base', 'A'],
                ['2 bases', 'AC'],
                ['4 bases', 'ACGT'],
                ['wrapped lines totalling 4', '>a\nAC\nGT'],
                ['two records, neither aligned, total is 6', '>a\nAC\n>b\nGTAC'],
                ['one aligned and one not', '>a\nACG\n>b\nGT'],
            ])('Should reject %s', (_name, input) => {
                expect(isNotValidDNASequence(input)).toBe(true);
            });

            it.each([
                ['single record', '>a\nACG'],
                ['wrapped lines totalling 3', '>a\nA\nCG'],
                ['two aligned records', '>a\nACG\n>b\nGTACGT'],
                ['no header at all', 'ACGTAC'],
            ])('Should accept %s', (_name, input) => {
                expect(isNotValidDNASequence(input)).toBe(false);
            });
        });
    });
});

describe('Format check and sequence check together', () => {
    // format check on the file, then sequence check on its text.
    const sequenceText = (file: Express.Multer.File) => file.buffer.toString('utf-8');

    it('Should accept a well-formed upload with valid bases', () => {
        const file = fastaFile('sequence.fa', '>one\nACG\n>two\nTGCTAC');
        expect(isNotValidFastaFormat(file)).toBe(false);
        expect(isNotValidDNASequence(sequenceText(file))).toBe(false);
    });

    it('Should pass the format check but fail the sequence check for an invalid base', () => {
        const file = fastaFile('sequence.fa', '>one\nACGNAC');
        expect(isNotValidFastaFormat(file)).toBe(false);
        expect(isNotValidDNASequence(sequenceText(file))).toBe(true);
    });

    it('Should accept a well-formed upload whose length is not a multiple of 3', () => {
        const file = fastaFile('sequence.fa', '>one\nACGT');
        expect(isNotValidFastaFormat(file)).toBe(false);
        expect(isNotValidDNASequence(sequenceText(file))).toBe(false);
    });
});
