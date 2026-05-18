import { describe, it, expect } from 'vitest';
import { buildPrompt, parseLLMResponse } from './llm';

const posts = [
  { title: 'Frame leak', score: 5, permalink: 'x' },
  { title: 'Release date confirmed?', score: 3, permalink: 'y' },
];

describe('buildPrompt', () => {
  it('includes every post title', () => {
    const prompt = buildPrompt(posts);
    expect(prompt).toContain('Frame leak');
    expect(prompt).toContain('Release date confirmed?');
  });

  it('asks for JSON with headline and sentences', () => {
    const prompt = buildPrompt(posts);
    expect(prompt).toContain('headline');
    expect(prompt).toContain('sentences');
  });
});

describe('parseLLMResponse', () => {
  it('parses plain JSON', () => {
    const out = parseLLMResponse('{"headline":"BREAKING","sentences":["one","two"]}');
    expect(out).toEqual({ headline: 'BREAKING', sentences: ['one', 'two'] });
  });

  it('parses JSON wrapped in code fences', () => {
    const out = parseLLMResponse('```json\n{"headline":"H","sentences":["s"]}\n```');
    expect(out).toEqual({ headline: 'H', sentences: ['s'] });
  });

  it('throws when required fields are missing', () => {
    expect(() => parseLLMResponse('{"headline":"H"}')).toThrow(/sentences/);
  });

  it('extracts JSON even with leading prose before a code fence', () => {
    const raw = 'Here is the JSON:\n```json\n{"headline":"H","sentences":["s"]}\n```';
    expect(parseLLMResponse(raw)).toEqual({ headline: 'H', sentences: ['s'] });
  });

  it('throws a clear error for input with no JSON object', () => {
    expect(() => parseLLMResponse('not json at all')).toThrow(/no JSON object/);
  });
});
