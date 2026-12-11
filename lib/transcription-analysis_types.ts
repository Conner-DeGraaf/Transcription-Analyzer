
interface AnalysisResult{
    header: string,
    //DNA Analysis
    nucleotideLength: number,
    gc: GCContent,
    // Transcription
    RNASequence: Sequence,
    translatedSequences: Array<Sequence>,
    rnaDownload: string,
    translatedSequencesDownload: string
}

interface GCContent{
    guaninePercent: number, // ect. 35.4% G as 35.4
    cytosinePercent : number
}
interface Sequence
{
    header: string,
    content: string
}

export type {AnalysisResult, GCContent, Sequence};