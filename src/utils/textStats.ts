export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  paragraphs: number;
}

export function computeTextStats(text: string): TextStats {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const paragraphs = trimmed
    ? text.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length
    : 0;

  return {
    words,
    characters,
    charactersNoSpaces,
    paragraphs,
  };
}
