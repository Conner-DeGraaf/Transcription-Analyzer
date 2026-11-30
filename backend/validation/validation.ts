

/**
 * Check if a FASTA file's sequences are valid.
 * @param fileData A complete FASTA file's contents, assumed to already be checked via
 * @returns If the DNA sequences in the file use valid bases only.
 */
export function isNotValidDNASequence(fileData: string): boolean {
    if (!fileData) {
        return true;
    }

    // one bucket, allows header-less input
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
        return true;
    }

    return sequences.some(
        (seq) => seq.length % 3 !== 0 || !/^[ACGT]+$/i.test(seq)
    );
}

/**
 * Check if a file is in the FASTA format. Does not check the sequences themselves.
 * @param file A FASTA file from Multer
 * @returns If the file is a valid FASTA file. Does not check the sequences themselves.
 */
export function isNotValidFastaFormat(file?: Express.Multer.File): boolean {
    if (!file) return true;


    const originalName = file.originalname || '';


    // Validate file extension (.fasta, .fa, .fna)
    const validExtension = /\.(fasta|fa|fna|ffn|fas)$/i.test(originalName);
    if (!validExtension) return true;


    // Inspect file content
    const fileContent = file.buffer.toString('utf-8').replace(/^\uFEFF/, '').trim();
    if (!fileContent) return true;


    const lines = fileContent.split(/\r?\n/);


    let headerCount = 0;
    let currentSequenceLength = 0;


    // Check each header and its associated sequence length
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
