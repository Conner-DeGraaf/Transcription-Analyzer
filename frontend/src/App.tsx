/* Front loading page for website */
import { useEffect, useState, ChangeEvent } from 'react';
import axios from 'axios';
import './App.css';
import {AnalysisView} from "./results.tsx";
import { AnalysisResult } from '../../lib/transcription-analysis_types'


function App() {
  const [file, setFile] = useState<File | null>(null);
  const [direction, setDirection] = useState<string>("");
  const [seprateResults, setSeperateResults] = useState<string>("");
  const [result, setResult] = useState<AnalysisResult[] | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setResult(null);
      setDownloadUrl(null);
    }
  };

  const handleDirectionChange = (e: ChangeEvent<HTMLSelectElement>) => {
    if (e.target.value) {
      setDirection(e.target.value);
      setResult(null);
    }
  };

  const handleSeperateResults = (e: ChangeEvent<HTMLSelectElement>) => {
    if (e.target.value) {
      setSeperateResults(e.target.value);
      setResult(null);
    }
  };

  const handleUpload = async (e: ChangeEvent<HTMLFormElement>) => {
    console.log("handling upload");
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('direction', direction);
    formData.append('separateResults', seprateResults);

    try {

      console.log("Posting");
      const response = await axios.post<AnalysisResult | AnalysisResult[]>('/api/analyze', formData);
      
      console.log(response.data)

      const results = Array.isArray(response.data) ? response.data : [response.data];
      if (results.length === 0) {
        throw new Error('No sequence results were returned.');
      }
      
      const fastaContent = results
        .map(({ RNASequence }) => `${RNASequence.header.replace(/[\r\n]+$/, '')}\n${RNASequence.content}\n`)
        .join('\n') + '\n';
      const fastaFile = new Blob([fastaContent], { type: 'text/plain' });
      setDownloadUrl(URL.createObjectURL(fastaFile));
      setResult(results);
      setUploadError(null);

      console.log("Response Received " + JSON.stringify(response.data));
    } catch (error: unknown) {
      let message = 'Upload failed. Please try again.';

      if (error instanceof Error) {
        message = error.message;
      } else if (typeof error === 'string') {
        message = error;
      }
      
      setUploadError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <section id="center">
        <h1 className='font-display'>Transcription Analyzer</h1>
        <div className='bg-[#1E293B] shadow-md rounded-xl p-10 m-10'>
          <form onSubmit={handleUpload} className='mb-5 space-y-3 lg:space-y-1'>
          <input
              type="file"
              onChange={handleFileChange}
              aria-label="Upload FASTA file"
              accept=".fa,.fasta,.fna,.ffn,.fas" // Explicitly don't include .faa because those are for amino acid sequences
              className='font-display w-full h-full rounded-md bg-[#334155] text-[#F8FAFC] p-2'
              required
            />
          <div className='grid grid-cols-2 gap-2'>
            <select
              name="direction"
              aria-label="Direction of Strand"
              className='font-display rounded-md bg-[#334155] text-[#F8FAFC] p-2'
              onChange={handleDirectionChange}
              disabled={!file||loading}
              required>
              <option value="">Direction</option>
              <option value="5'->3'">{"5' -> 3'"}</option>
              <option value="3'->5'">{"3' -> 5'"}</option>
            </select>
            <select
              name="resulting sequences"
              aria-label="Resulting Sequences for output"
              className='font-display rounded-md bg-[#334155] text-[#F8FAFC] p-2'
              onChange={handleSeperateResults}
              disabled={!file||loading}
              required>
              <option value="">Resulting Sequences</option>
              <option value="true">2 or More</option>
              <option value="false">Just 1</option>
            </select>
          </div>
          <div>
            <button
              type="submit"
              className="bg-[#059669] text-white w-full py-2 px-4 rounded-lg hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              disabled={!file || loading || !direction}
            >
              {loading ? 'Analyzing...' : (file && direction ? ('Run Analysis on ' + file?.name) : 'Attach a file to run analysis')}
            </button>
          </div>
        </form>
        {uploadError &&(
          <div className='bg-red-600 w-full text-white rounded-lg p-2'>
            <p>There was an error: {uploadError}</p>
          </div>
        )}
        {result && file && downloadUrl && (
          <AnalysisView results={result} fileName={file.name} downloadUrl={downloadUrl} />
        )}
      </div>
      </section>

      <section id="spacer"></section>

    </>

  )
}

export default App