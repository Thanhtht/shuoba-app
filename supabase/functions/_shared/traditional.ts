// Converts Simplified Chinese to Traditional, character by character, for the voice fallback (E02 design, TQ-2).
// Loaded only when the fallback is switched on, so a missing package can never stop the normal path.
let converter: ((text: string) => string) | undefined;

export async function toTraditional(text: string): Promise<string> {
  if (!converter) {
    const { Converter } = await import('npm:opencc-js@1.4.2/cn2t');
    converter = Converter({ from: 'cn', to: 'tw' }) as (value: string) => string;
  }
  return Array.from(text).map((ch) => converter!(ch)).join('');
}
