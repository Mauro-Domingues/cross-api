import {
  existsSync,
  mkdirSync,
  writeFileSync,
  unlinkSync,
  readFileSync,
  appendFileSync,
  truncateSync,
  readdirSync,
  rmSync,
} from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import type { IMultiFileDTO } from '#interfaces/IMultiFileDTO';
import type {
  IFileManagerDTO,
  IManifestDTO,
} from '#interfaces/ISingletonDTO/index';
import { Manifest } from '#tools/manifest';

export class FileManager {
  private static instance: IFileManagerDTO;
  private readonly manifest: IManifestDTO;
  private readonly root: string;

  private constructor() {
    this.manifest = Manifest.getInstance();
    this.root = cwd();
  }

  public static getInstance(): IFileManagerDTO {
    if (!FileManager.instance) {
      FileManager.instance = new FileManager();
    }
    return FileManager.instance;
  }

  public resolvePath(path: Array<string>): string {
    return resolve(this.root, ...path);
  }

  public checkIfExistsSync(path: Array<string>): boolean {
    return existsSync(this.resolvePath(path));
  }

  public filterPathSync(
    path: Array<string>,
    fileName: string,
  ): Array<Array<string>> {
    const files = readdirSync(this.resolvePath(path));

    return files
      .filter(
        file =>
          new RegExp(String.raw`^\d+-${fileName}\.ts$`).exec(file) !== null,
      )
      .map(filtredFile => path.concat([filtredFile]));
  }

  public createDirSync(path: Array<string>): string | undefined {
    const resolved = this.resolvePath(path);

    this.manifest.recordDir(resolved);

    return mkdirSync(resolved, { recursive: true });
  }

  public createFile(path: Array<string>, data: string): void {
    const resolved = this.resolvePath(path);

    this.manifest.recordFile(resolved);

    return appendFileSync(resolved, data);
  }

  public createFileSync(path: Array<string>, data: string): void {
    const resolved = this.resolvePath(path);

    this.manifest.recordFile(resolved);

    return appendFileSync(resolved, data);
  }

  public removeDir(path: Array<string>): void {
    return rmSync(this.resolvePath(path), { recursive: true, force: true });
  }

  public removeFile(path: Array<string>): void {
    const resolved = this.resolvePath(path);

    this.manifest.recordFile(resolved);

    return unlinkSync(resolved);
  }

  public readFileSync(path: Array<string>): string {
    return readFileSync(this.resolvePath(path), 'utf8');
  }

  public writeFileSync(path: Array<string>, data: string): void {
    const resolved = this.resolvePath(path);

    this.manifest.recordFile(resolved);

    return writeFileSync(resolved, data, {
      encoding: 'utf8',
      flag: 'w',
    });
  }

  public truncateFileSync(path: Array<string>): void {
    const resolved = this.resolvePath(path);

    this.manifest.recordFile(resolved);

    return truncateSync(resolved);
  }

  public checkAndCreateFile(
    path: Array<string>,
    instance: {
      execute(): string;
    },
  ): void {
    if (this.checkIfExistsSync(path)) {
      this.truncateFileSync(path);
    }
    return this.createFile(path, instance.execute());
  }

  public checkAndCreateDirSync(path: Array<string>): void {
    if (!this.checkIfExistsSync(path)) {
      this.createDirSync(path);
    }
  }

  public removeMultiDir(paths: Array<Array<string>>): void {
    return paths.forEach(path => this.removeDir(path));
  }

  public checkAndRemoveMultiFile(paths: Array<Array<string>>): void {
    return paths.forEach(file => {
      if (this.checkIfExistsSync(file)) {
        this.removeFile(file);
      }
    });
  }

  public checkAndCreateMultiFile(data: Array<IMultiFileDTO>): void {
    return data.forEach(fileData => this.checkAndCreateFile(...fileData));
  }

  public checkAndCreateMultiDirSync(paths: Array<Array<string>>): void {
    return paths.forEach(dir => this.checkAndCreateDirSync(dir));
  }
}
