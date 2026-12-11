import { describe, it, expect } from 'vitest';
import request, { Response } from 'supertest'
import path from 'path'
import app from './index'
import { getTestExports, SaveResults } from './results'

async function uploadTestFile(fileName = 'TestGenome.fa', separateResults = false): Promise<Response> {
    const filePath = path.resolve(__dirname, `../test_genomes/${fileName}`);
    return await request(app)
        .post('/api/analyze')
        .attach('file', filePath)
        .field('direction', "5'->3'")
        .field('separateResults', separateResults);
}

describe('POST /api/results', () => {
    describe("FR-39", () => {
        it('Should return error 400 if nothing is available to export.', async () => {
            const res = await request(app).get('/api/results/ThisDoesNotExist');
            expect(res.status).toBe(400);
            expect(res.text).toBe("Result has expired, or could not be found.");
        });
    });
    describe("FR-37", () => {
        it('Should give a valid download url for the output file.', async () => {
            const uploadRes = await uploadTestFile();
            expect(uploadRes.status).toBe(200);
            const res = await request(app).get(uploadRes.body.rnaDownload);
            expect(res.status).toBe(200);
            expect(res.text.substring(0, 20)).toBe(">ref|NC_000001.11|:2");
        });
    });
    describe("FR-36", () => {
        it('A file is generated from input.', async () => {
            const _testExports = getTestExports()
            expect(_testExports).toBeDefined();
            expect(_testExports?.transcriptionResults).toBeDefined();
            _testExports?.transcriptionResults.clear();
            SaveResults('TESTFILENAME', [{ content: 'UTA', header: '> TESTHEADER' }]);

            expect(_testExports?.transcriptionResults.size).toBe(1);
        });
        it('A correct header is included at the end of transcription output file.', async () => {
            const _testExports = getTestExports()
            expect(_testExports).toBeDefined();
            expect(_testExports?.transcriptionResults).toBeDefined();
            SaveResults('TESTFILENAME', [{ content: 'UTA', header: '> TESTHEADER' }]);

            const generatedKey = _testExports.transcriptionResults.keys().next().value!;
            const storedResult = _testExports.transcriptionResults.get(generatedKey);
            expect(storedResult?.fileData.substring(0, 12)).toBe("> TESTHEADER");
        });
        it('A correct header is included at the end of transcription output file.', async () => {
            const _testExports = getTestExports()
            expect(_testExports).toBeDefined();
            expect(_testExports?.transcriptionResults).toBeDefined();
            SaveResults('TESTFILENAME', [{ content: 'UTA', header: '> TESTHEADER' }]);

            expect(_testExports != null);
            const generatedKey = _testExports!.transcriptionResults.keys().next().value!;
            const storedResult = _testExports!.transcriptionResults.get(generatedKey);
            expect(storedResult?.fileData.substring(0, 12)).toBe("> TESTHEADER");
        });
        it('RNA is found on the second line of the transcription output file.', async () => {
            const _testExports = getTestExports()
            expect(_testExports).toBeDefined();
            expect(_testExports?.transcriptionResults).toBeDefined();
            SaveResults('TESTFILENAME', [{ content: 'UTA', header: '> TESTHEADER' }]);
            expect(_testExports != null);
            const generatedKey = _testExports!.transcriptionResults.keys().next().value!;
            const storedResult = _testExports!.transcriptionResults.get(generatedKey);
            expect(storedResult?.fileData.substring(storedResult?.fileData.indexOf('\n') + 1)).toBe("UTA");
        });
        
        it('RNA results can be found in a file per sequence.', async () => {
            const uploadRes = await uploadTestFile('TestGenomeMultipleSeq.fa', true);
            expect(uploadRes.body.error).toBeUndefined();
            
            expect(uploadRes).toBeDefined();
            for(let i = 0; i < 3; i++)
            {
                const res = await request(app).get(uploadRes.body[i].rnaDownload);
                expect(res.status).toBe(200);
                expect(res.text.substring(0, 20)).toBe(">ref|NC_000001.11|:2");
            }
        });
    });
    describe("FR-37", async () => {
        it('A valid file is available for download from the provided link.', async () => {

            const uploadRes = await uploadTestFile('TestGenome.fa');
            expect(uploadRes.body.error).toBeUndefined();
            
            expect(uploadRes).toBeDefined();
            const res = await request(app).get(uploadRes.body.translatedSequencesDownload);
            expect(res.status).toBe(200);
        });
        it('The header for the translated file is correct', async () => {

            const uploadRes = await uploadTestFile('TestGenome.fa');
            expect(uploadRes.body.error).toBeUndefined();
            
            expect(uploadRes).toBeDefined();
            const res = await request(app).get(uploadRes.body.translatedSequencesDownload);
            expect(res.status).toBe(200);
            expect(res.text.substring(0, 20)).toBe(">ref|NC_000001.11|:2");
        });
    });
    describe("FR-38", () => {
        it('Should report successful analysis with valid DNA file.', async () => {
            const uploadRes = await uploadTestFile();
            expect(uploadRes.status).toBe(200);
        });
        it('Should report unsuccessful analysis with invalid DNA file.', async () => {
            const uploadRes = await uploadTestFile('InvalidLengthGenome.fa');
            expect(uploadRes.status).not.toBe(200);
            expect(uploadRes.status).not.toBe(500); // Ensure it is not just an internal server error, but a proper invalid DNA response.
        });
    });
}
);