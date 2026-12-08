import {
  existsSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { cwd } from 'node:process';
import type { IManifestEntryDTO } from '#interfaces/IManifestEntryDTO';
import type { IManifestDTO } from '#interfaces/ISingletonDTO/index';

export class Manifest {
  private static instance: IManifestDTO;
  private readonly entries: Map<string, IManifestEntryDTO>;
  private readonly internalPath: string;
  private readonly path: string;
  private recording: boolean;

  private constructor() {
    const root = cwd();

    this.internalPath = resolve(root, '.cross');
    this.path = resolve(this.internalPath, 'manifest.json');
    this.entries = new Map<string, IManifestEntryDTO>();
    this.recording = true;
  }

  public static getInstance(): IManifestDTO {
    if (!Manifest.instance) {
      Manifest.instance = new Manifest();
    }
    return Manifest.instance;
  }

  private shouldSkip(path: string): boolean {
    return (
      !this.recording ||
      path === this.internalPath ||
      path.startsWith(`${this.internalPath}\\`) ||
      path.startsWith(`${this.internalPath}/`) ||
      this.entries.has(path)
    );
  }

  private highestMissing(path: string): string {
    const parent = dirname(path);

    if (parent === path || existsSync(parent)) return path;

    return this.highestMissing(parent);
  }

  public stop(): void {
    this.recording = false;
  }

  public recordFile(path: string): void {
    const absolute = resolve(path);

    if (this.shouldSkip(absolute)) return;

    this.entries.set(
      absolute,
      existsSync(absolute)
        ? {
            kind: 'file',
            path: absolute,
            previous: readFileSync(absolute, 'utf8'),
          }
        : { kind: 'file', path: absolute },
    );
  }

  public recordDir(path: string): void {
    const absolute = resolve(path);

    if (this.shouldSkip(absolute) || existsSync(absolute)) return;

    const highest = this.highestMissing(absolute);

    if (this.entries.has(highest)) return;

    this.entries.set(highest, { kind: 'dir', path: highest });
  }

  public read(): Array<IManifestEntryDTO> {
    if (!existsSync(this.path)) return [];

    return JSON.parse(
      readFileSync(this.path, 'utf8'),
    ) as Array<IManifestEntryDTO>;
  }

  public clear(): void {
    if (existsSync(this.path)) unlinkSync(this.path);
  }

  public flush(): void {
    mkdirSync(this.internalPath, { recursive: true });

    writeFileSync(
      this.path,
      JSON.stringify([...this.entries.values()], null, 2),
      'utf8',
    );
  }
}
