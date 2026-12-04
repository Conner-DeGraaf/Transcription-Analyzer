
import { Sequence } from '../lib/transcription-analysis_types'
/**
 * Only parses the first sequence in a file.
 * probably either error out when given multiple sequences, concat sequences, or at least notify the user only the first sequence was used. 
 * @param rawFASTA The contents fo the FASTA file
 * @param rawFASTA Either "5'->3'" or "3'->5'"
 * @returns a string of dna 
 */
export function parseDNAFromFASTA(rawFASTA: string, direction: string): Array<Sequence> {
    if(!(["5'->3'","3'->5'"].includes(direction))) throw new Error("direction is invalid, must be either 5'->3' or 3'->5'");

    // Remove positional markers
    rawFASTA = rawFASTA
        .replace(/\[\d+\]/g, '');

    
    const sequences: Array<Sequence> = [];
    let lastHeaderIndex = 0;
    while(lastHeaderIndex < rawFASTA.length - 1)
    {
        const headerIndex = rawFASTA.indexOf('>', lastHeaderIndex);
        const headerEnd = rawFASTA.indexOf('\n', headerIndex);
        const header = rawFASTA.substring(headerIndex, headerEnd);
        lastHeaderIndex = rawFASTA.indexOf('>', headerEnd);
        if(lastHeaderIndex == -1) lastHeaderIndex = rawFASTA.length;
        let content = rawFASTA.substring(headerEnd + 1, lastHeaderIndex).replace(/\s+/g, '');;
        if(direction == "3'->5'") content = content.split("").reverse().join("");
        sequences.push({header, content});
    }
    if(sequences.length == 0) throw Error("No sequences found in FASTA");
    return sequences;
}