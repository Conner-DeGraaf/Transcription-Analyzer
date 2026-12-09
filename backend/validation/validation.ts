/**
 * Check if the DNA sequences in a FASTA file are valid (UC3).
 * The file's structure is assumed to have already been checked by isNotValidFastaFormat.
 * @param fileData A complete FASTA file's contents (headers are optional).
 * @returns Null if the sequence is valid, otherwise the reason for the sequence being invalid.
 * not A, C, G or T (case-insensitive), or any record's length is not a multiple of 3.
 * Whitespace and position markers such as [12] are ignored.
 */
export function findDNASequenceErrors(fileData: string): string | null {
    if (!fileData) {
        return "Invalid DNA: No file data.";
    }

    // one bucket (for header-less input)
    const records: string[] = [''];

    for (const line of fileData.split(/\r?\n/)) {
        if (line.startsWith('>')) {
            records.push('');
        } else {
            records[records.length - 1] += line
                .replace(/\[\d+]/g, '')
                .replace(/\s+/g, '');
        }
    }

    // isNotValidFastaFormat rejects header-only records, so they're ignored here
    const sequences = records.filter((seq) => seq.length > 0);
    if (sequences.length === 0) {
        return "Invalid DNA: Blank sequence, no actual DNA.";
    }

    // FR-11: only A, C, G, T (any case). FR-34: every record is a multiple of 3.
    if (sequences.some(
        (seq) => seq.length % 3 !== 0
    )) return "Invalid DNA: Sequence length is not a multiple of 3.";
    if (sequences.some(
        (seq) => !/^[ACGT]+$/i.test(seq)
    )) return "Invalid DNA: Contains non ACGT sequences.";
    return null;
}

/**
 * Check if a file is in the FASTA format (UC2). Does not check the bases themselves.
 * @param file A FASTA file from Multer
 * @returns True if the file is NOT a valid FASTA file: it is missing, has an unsupported
 * extension, is empty, has sequence data before the first header, or has a header
 * without sequence data.
 */
export function isNotValidFastaFormat(file?: Express.Multer.File): boolean {
    if (!file) return true;

    const originalName = file.originalname || '';

    // FR-05: validate file extension (.fasta, .fa, .fna, .ffn, .fas)
    const validExtension = /\.(fasta|fa|fna|ffn|fas)$/i.test(originalName);
    if (!validExtension) return true;

    // FR-06: inspect file content
    const fileContent = file.buffer.toString('utf-8').replace(/^\uFEFF/, '').trim();
    if (!fileContent) return true;

    const lines = fileContent.split(/\r?\n/);

    let headerCount = 0;
    let currentSequenceLength = 0;

    // FR-07: check each header and its associated sequence length
    for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine) continue; // Skip blank lines between records

        if (trimmedLine.startsWith('>')) {
            // If entering a new header, verify the preceding header had sequence content
            if (headerCount > 0 && currentSequenceLength === 0) {
                return true;
            }
            headerCount++;
            currentSequenceLength = 0;
        } else {
            // Sequence line appearing before any header is invalid
            if (headerCount === 0) return true;
            currentSequenceLength += trimmedLine.length;
        }
    }

    // Ensure at least one header was found and the final sequence is non-empty
    return headerCount === 0 || currentSequenceLength === 0;
}