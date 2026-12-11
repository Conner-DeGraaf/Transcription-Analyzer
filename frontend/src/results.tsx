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
export function AnalysisView({ results, fileName, downloadUrl }: { results: AnalysisResult[]; fileName: string; downloadUrl: string }) {
    const downloadFileName = `${fileName.replace(/\.[^.]+$/, '') || 'transcription'}.transcribed.frn`;

    return (
        <div className="bg-gray-900 text-white p-5 rounded-lg my-5">
            <h2>Analysis Results</h2>
            {results.map((result, index) => {
                const gcTotal = result.gc.guaninePercent + result.gc.cytosinePercent;

                return (
                    <section key={`${result.header}-${index}`} className="my-4">
                        <h3>{result.header.replace(/[\r\n]+$/, '')}</h3>
                        <p>Length: {result.nucleotideLength} bp</p>
                        <p>GC content: {gcTotal.toFixed(1)}%</p>
                        <pre className="whitespace-pre-wrap break-all">{result.RNASequence.content}</pre>
                    </section>
                );
            })}
            <a href={downloadUrl} download={downloadFileName} className="text-left text-lime-200">
                <p>Download complete RNA FASTA</p>
            </a>
        </div>
    )
}

