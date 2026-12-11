
import express, { Request, Response } from 'express';
import cors from 'cors';
import multer from 'multer';
import { AnalysisResult, Sequence } from '../lib/transcription-analysis_types';
import { GetResults, SaveResults } from './results';
import { findDNASequenceErrors, isNotValidFastaFormat } from './validation/validation';
import { parseDNAFromFASTA } from './parse-dna';
import { analyzeDNA } from './dnaAnalysis/dnaanalysis';
import { transcribeCodingDNA, transcribeTemplateDNA } from './transcription/transcription';
import { translateMRNA } from './aminoAcidTranslation/aminoAcid';
import { findCodingRegions } from './Start_Stop_Codon_Detection/Start_Stop_Codon';

import swaggerUi from 'swagger-ui-express';

const app = express();
app.use(cors());
app.use(express.json());

const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Transcription Analyzer API',
    version: '2.0.0',
    description: 'API documentation for the DNA to mRNA Transcription Analyzer',
  },
  paths: {
    '/api/analyze': {
      post: {
        summary: 'Analyze and transcribe a DNA FASTA file',
        description:
          'Accepts a FASTA file and sequence direction, validates it, and transcribes the DNA into an mRNA sequence.',
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  file: {
                    type: 'string',
                    format: 'binary',
                    description: 'The uploaded FASTA file (.fa, .fasta, .fna, .ffn, .fas)',
                  },
                  direction: {
                    type: 'string',
                    enum: ["5'->3'", "3'->5'"],
                    description: 'Sequence direction',
                  },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Successfully analyzed and transcribed DNA' },
          '400': { description: 'Bad Request (Missing file)' },
          '422': { description: 'Unprocessable Entity (Invalid format or sequence)' },
        },
      },
    },
    '/api/results/{id}': {
      get: {
        summary: 'Download the transcribed FASTA result',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          '200': { description: 'Successfully downloaded the transcription result' },
          '400': { description: 'Result has expired, or could not be found' },
        },
      },
    },
  },
};
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec))



// Store files in memory without writing to disk
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

interface MulterRequest extends Request {
    file?: Express.Multer.File;
    body: {
        direction?: string; // "5'->3'" or "3'->5'"
        separateResults?: string;
        transcribeCodingRegions?: string;
    }
}

function GenerateAnalysisResultFromSequence(seq: Sequence, filename: string, direction: string, iterationIdentifier: string): AnalysisResult {
    const result: AnalysisResult = analyzeDNA(seq);
    result.header = seq.header;

    // Add Transcription Results to AnalysisResult
    result.RNASequence = {
        header: seq.header,
        content: direction == "5'->3'" ? transcribeCodingDNA(seq.content) : transcribeTemplateDNA(seq.content)
    }
    result.rnaDownload = SaveResults(`${filename} (${iterationIdentifier})`, [result.RNASequence]);

    const codingRegions : string[] = findCodingRegions(result.RNASequence.content);
    
    result.translatedSequences = [];
    for(let i = 0; i < codingRegions.length; i++)
    {
      result.translatedSequences.push({
        header: seq.header + ` Translated ${i}`,
        content: translateMRNA(codingRegions[i])
      })
    }

    result.translatedSequencesDownload = SaveResults(`${filename} (${iterationIdentifier})`, result.translatedSequences, ".translated.faa")

    return result;
}

function GenerateAnalysisResults(separateResults: boolean, dnaSequences: Array<Sequence>, filename: string, direction: string): Array<AnalysisResult> {
    const results: Array<AnalysisResult> = [];
    if (separateResults) {
        for (let i = 0; i < dnaSequences.length; i++) {
            results.push(GenerateAnalysisResultFromSequence(dnaSequences[i], filename, direction, (i).toString()));
        }
    }
    else {
        const combinedSequence: Sequence = { content: "", header: "" };
        if (dnaSequences.length > 1) combinedSequence.header = dnaSequences[0].header + ` and ${dnaSequences.length - 1} other sequences.`;
        else combinedSequence.header = dnaSequences[0].header;

        for (let i = 0; i < dnaSequences.length; i++) {
            combinedSequence.content += dnaSequences[i].content;
        }
        results.push(GenerateAnalysisResultFromSequence(combinedSequence, filename, direction, ""));
    }
    return results;
}

/**
 * @openapi
 * /api/analyze:
 *   post:
 *     summary: Analyze and transcribe a DNA FASTA file
 *     description: Accepts a FASTA file and sequence direction, validates it, and transcribes the DNA into an mRNA sequence.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: The uploaded FASTA file (.fa, .fasta, .fna, .ffn, .fas)
 *               direction:
 *                 type: string
 *                 enum: ["5'->3'", "3'->5'"]
 *                 description: Sequence direction
 *     responses:
 *       200:
 *         description: Successfully analyzed and transcribed DNA
 *       400:
 *         description: Bad Request (Missing file)
 *       422:
 *         description: Unprocessable Entity (Invalid format or sequence)
 */
app.post('/api/analyze', upload.single('file'), (req: MulterRequest, res: Response): Response | undefined => {

    // If you want to learn more about req.file look at
    // https://github.com/expressjs/multer#API
    // It will tell you where to get file size, name, encoding ect.
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded.' });
    }

    // Validate FASTA file
    if (isNotValidFastaFormat(req.file)) {
        return res.status(422).json({ error: 'Invalid FASTA file format.' });
    }

    // This is the raw file buffer that contains the uploaded FASTA file.
    const fileData = req.file.buffer.toString('utf-8');

    const seqError = findDNASequenceErrors(fileData);
    if (seqError != null) {
        return res.status(422).json({ error: seqError });
    }

    const dnaSequences = parseDNAFromFASTA(fileData, req.body.direction!);

    const results = GenerateAnalysisResults(req.body.separateResults === "true", dnaSequences, req.file.originalname, req.body.direction!);
    
    if(req.body.separateResults === "true") res.json(results);
    else res.json(results[0]);
});
/**
 * @openapi
 * /api/results/:
 *   post:
 *     summary: Gets the resultant fasta file after transcription.
 *     description: Accepts a FASTA file and sequence direction, validates it, and transcribes the DNA into an mRNA sequence.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: The uploaded FASTA file (.fa, .fasta, .fna, .ffn, .fas)
 *               direction:
 *                 type: string
 *                 enum: ["5'->3'", "3'->5'"]
 *                 description: Sequence direction
 *     responses:
 *       200:
 *         description: Successfully analyzed and transcribed DNA
 *       400:
 *         description: Bad Request (Missing file)
 *       422:
 *         description: Unprocessable Entity (Invalid format or sequence)
 */
app.get('/api/results/:id', GetResults);


if (process.env.NODE_ENV != 'test') {
    app.listen(3420, () => console.log('Backend running on port 3420'));
}

export default app;