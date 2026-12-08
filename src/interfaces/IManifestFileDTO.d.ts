import type { IManifestEntryDTO } from '#interfaces/IManifestEntryDTO';

export interface IManifestFileDTO {
  readonly command: Array<string>;
  readonly entries: Array<IManifestEntryDTO>;
}
