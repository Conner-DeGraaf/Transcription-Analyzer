/* Results + Export area for main page */
import type { AnalysisResult } from '../../lib/transcription-analysis_types';
import './App.css';

/**
 * Displays analysis details for each sequence and provides one download
 * containing all results in FASTA format.
 * @param props.results - Sequence analysis results to display.
 * @param props.fileName - Uploaded filename used to create the download filename.
 * @param props.downloadUrl - URL for the generated FASTA download.
 */
export function AnalysisView({ results }: { results: AnalysisResult[]; }) {


    return (
        <div className="bg-gray-900 text-white p-5 rounded-lg my-5">
            <h2>Analysis Results</h2>
            {results.map((result, index) => {
                const gcTotal = result.gc.guaninePercent + result.gc.cytosinePercent;
                let combinedProteinText = "";
                if (result.translatedSequences) {
                    for (let i = 0; i < result.translatedSequences.length; i++) {
                        combinedProteinText += result.translatedSequences[i].header + "\n";
                        combinedProteinText += result.translatedSequences[i].content + "\n";
                    }
                }

                return (
                    <section key={`${result.header}-${index}`} className="my-4">
                        <div className="bg-gray-900 text-white p-5 rounded-lg my-5 border-gray-500 border-2 ">
                            <h3 className='underline'>{result.header.replace(/[\r\n]+$/, '')}</h3>

                            <div className="flex w-full items-center justify-evenly">
                                <p>Length: {result.nucleotideLength} bp</p>
                                <p>GC content: {gcTotal.toFixed(1)}%</p>

                            </div>
                            <h3>mRNA:</h3>
                            <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm text-left font-mono border border-slate-800">
                                {result.RNASequence.content.substring(0, 2000)}
                            </pre>

                            <div className="relative">
                                <p className="peer underline decoration-dotted">Protein</p>

                                <span
                                    className="bottom-full left-1/2 -translate-x-1/2 absolute
                                text-stone-50 text-xs bg-stone-800 opacity-0 px-2 py-1 rounded-md w-max
                                -translate-y-0.5 peer-hover:-translate-y-1 peer-hover:opacity-100 transition-all"
                                >
                                    All proteins starting from start codons and ending on end codons.
                                </span>
                            </div>
                            <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm text-left font-mono border border-slate-800">
                                {combinedProteinText.substring(0, 2000)}
                            </pre>

                            <div className='flex w-full items-center justify-evenly'>
                                <a href={result.rnaDownload} download className="text-left text-lime-200">
                                    <p>Download RNA FASTA</p>
                                </a>
                                <a href={result.translatedSequencesDownload} download className="text-left text-lime-200">
                                    <p>Download Amino Acid FASTA</p>
                                </a>
                            </div>
                        </div>
                    </section>
                );
            })}
        </div>
    )
}

