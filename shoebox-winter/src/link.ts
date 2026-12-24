/** Boxes sent by link. A packed box is thousands of letters, so it is squeezed first. */

const SQUEEZED = 'z';
const PLAIN = 'p';
/** Longer than any box. A link that unfolds into more than this is not one of ours. */
const LONGEST = 200_000;

async function through(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    length += value.length;
    if (length > LONGEST) {
      await reader.cancel();
      throw new RangeError('Too long for a box');
    }
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

/** A packed box as letters that can go in an address. */
export async function toLink(box: string): Promise<string> {
  const bytes = new TextEncoder().encode(box);
  const squeeze = 'CompressionStream' in globalThis;
  const small = squeeze ? await through(bytes, new CompressionStream('deflate-raw')) : bytes;
  let letters = '';
  for (const byte of small) letters += String.fromCharCode(byte);
  return (squeeze ? SQUEEZED : PLAIN) + btoa(letters).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

/** The packed box in a link, or null if the link is damaged. */
export async function fromLink(code: string): Promise<string | null> {
  try {
    const letters = atob(code.slice(1).replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(letters, (letter) => letter.charCodeAt(0));
    if (code[0] === PLAIN) return new TextDecoder().decode(bytes);
    if (code[0] === SQUEEZED) return new TextDecoder().decode(await through(bytes, new DecompressionStream('deflate-raw')));
  } catch {
    // Cut short or mistyped.
  }
  return null;
}
