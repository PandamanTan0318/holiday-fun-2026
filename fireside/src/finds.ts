/** Everything in the room that is worth finding. Each lights one bulb on the mantel. */
export const FINDS = [
  'pudding',
  'nutmeg',
  'soot',
  'fig',
  'treats',
  'fire',
  'yarn',
  'cookies',
  'kitten',
  'clock',
  'window',
  'tree',
] as const;
export type Find = (typeof FINDS)[number];

export const SAVED_AS = 'winters-nap:found';

const isFind = (text: string): text is Find => (FINDS as readonly string[]).includes(text);

/** The things found so far, in the order they were found. */
export class Finds {
  private readonly found: Set<Find>;

  constructor(saved: string | null = null) {
    this.found = new Set((saved ?? '').split(' ').filter(isFind));
  }

  get count(): number {
    return this.found.size;
  }

  get complete(): boolean {
    return this.found.size === FINDS.length;
  }

  has(find: Find): boolean {
    return this.found.has(find);
  }

  /** True only the first time. */
  add(find: Find): boolean {
    if (this.found.has(find)) return false;
    this.found.add(find);
    return true;
  }

  clear(): void {
    this.found.clear();
  }

  toString(): string {
    return [...this.found].join(' ');
  }
}
