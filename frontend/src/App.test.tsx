// @vitest-environment jsdom

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import { afterEach, describe, it, expect, vi } from 'vitest';
import App from './App';
import type { AnalysisResult } from '../../lib/transcription-analysis_types';

// This file can be used to write frontend unit tests

// I've written this example, but we should make at least one for every frontend requirement.

// If you want to test new files in the future, any *.test.jsx file should be tested when you run `npm run test`.

function getDummyFile(): File
{
  return new File(['> TESTHEADER\nATCG'], 'dna.fasta', { type: 'text/plain' });
}

function getDummyResult(header: string, content: string): AnalysisResult {
  return {
    header,
    nucleotideLength: content.length,
    gc: { guaninePercent: 25, cytosinePercent: 25 },
    RNASequence: { header, content },
    rnaDownload: '/api/results/test'
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('App Component', () => {
  describe("FR-01", () => {
    it('disables the analyze button when no file is selected', () => {
      render(<App />);
      const button = screen.getByRole('button', { name: /Run Analysis/i });
      expect(button).toBeDisabled();
    });

    it('enables the button after selecting a file and direction', async () => {
      render(<App />);
      const user = userEvent.setup();
      const input = screen.getByLabelText('Upload FASTA file'); // the file input. Make sure to update this if you change the label
      const selection = screen.getByLabelText('Direction of Strand');
      const button = screen.getByRole('button', { name: /Run Analysis/i });

      const dummyFile = getDummyFile();
      fireEvent.change(input, { target: { files: [dummyFile] } });
      await user.selectOptions(selection, "5'->3'");
      
      expect(button).not.toBeDisabled();
    });
    
  })
  describe("FR-26", () =>
  {
    it('DNA Analysis can be requested', async () =>
    {
      const user = userEvent.setup();
      const postSpy = vi.spyOn(axios, 'post').mockResolvedValue({ data: [] });

      render(<App />);
      const input = screen.getByLabelText('Upload FASTA file'); // the file input. Make sure to update this if you change the label
      const selection = screen.getByLabelText('Direction of Strand');
      const button = screen.getByRole('button', { name: /Run Analysis/i });
      
      const dummyFile = getDummyFile();
      await user.upload(input, dummyFile);
      await user.selectOptions(selection, "5'->3'");

      expect(button).not.toBeDisabled();
      fireEvent.submit(button.closest('form')!);

      const formData = new FormData();
      formData.append('file', dummyFile);
      formData.append('direction', "5'->3'");
      formData.append('separateResults', '');

      await waitFor(() => 
        expect(postSpy).toHaveBeenCalledWith('/api/analyze', formData)
      );
    })
  })

  it('renders array results together with one download for the uploaded file', async () => {
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:combined-results');
    vi.stubGlobal('URL', {
      createObjectURL,
      revokeObjectURL: vi.fn()
    });
    vi.spyOn(axios, 'post').mockResolvedValue({
      data: [
        getDummyResult('> Sequence one', 'AUG'),
        getDummyResult('> Sequence two', 'GCA')
      ]
    });

    render(<App />);
    const user = userEvent.setup();
    await user.upload(screen.getByLabelText('Upload FASTA file'), getDummyFile());
    await user.selectOptions(screen.getByLabelText('Direction of Strand'), "5'->3'");
    await user.selectOptions(screen.getByLabelText('Resulting Sequences for output'), 'true');
    fireEvent.submit(screen.getByRole('button', { name: /Run Analysis/i }).closest('form')!);

    expect(await screen.findByText('> Sequence one')).toBeInTheDocument();
    expect(screen.getByText('> Sequence two')).toBeInTheDocument();
    const download = await screen.findByRole('link', { name: 'Download complete RNA FASTA' });
    expect(download).toHaveAttribute('download', 'dna.transcribed.frn');
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    await expect(createObjectURL.mock.calls[0][0].text()).resolves.toBe(
      '> Sequence one\nAUG\n\n> Sequence two\nGCA\n\n'
    );
  });

  it('also accepts a single combined result object', async () => {
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:combined-results'),
      revokeObjectURL: vi.fn()
    });
    vi.spyOn(axios, 'post').mockResolvedValue({
      data: getDummyResult('> Combined sequences', 'AUGGCA')
    });

    render(<App />);
    const user = userEvent.setup();
    await user.upload(screen.getByLabelText('Upload FASTA file'), getDummyFile());
    await user.selectOptions(screen.getByLabelText('Direction of Strand'), "5'->3'");
    await user.selectOptions(screen.getByLabelText('Resulting Sequences for output'), 'false');
    fireEvent.submit(screen.getByRole('button', { name: /Run Analysis/i }).closest('form')!);

    expect(await screen.findByText('> Combined sequences')).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  // TODO: FR27-29

  // TODO: Implement this when the front end fully displays the RNA URL:
  /*describe("FR-37", () => {
    // The Transcription Analyzer SHALL be able to hand the generated file to the browser for download when file generation completes.
  })*/
});