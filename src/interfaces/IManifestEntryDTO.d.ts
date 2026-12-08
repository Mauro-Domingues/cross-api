export interface IManifestEntryDTO {
  readonly kind: 'file' | 'dir';
  readonly path: string;
  readonly previous?: string;
}
