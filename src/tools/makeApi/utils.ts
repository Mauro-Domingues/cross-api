import { CreateBaseConfig } from '#templates/utils/baseConfig';
import { CreateCombinations } from '#templates/utils/combinations';
import { CreateConvertToCron } from '#templates/utils/convertToCron';
import { CreateConvertToMilliseconds } from '#templates/utils/convertToMilliseconds';
import { CreateDecimaAdjust } from '#templates/utils/decimalAdjust';
import { CreateErrorLog } from '#templates/utils/errorLog';
import { CreateErrorResponse } from '#templates/utils/errorResponse';
import { CreateGetExceptionOptions } from '#templates/utils/getExceptionOptions';
import { CreateJsonToXml } from '#templates/utils/jsonToXml';
import { CreateIndexMapper } from '#templates/utils/mappers/indexMapper';
import { CreateMapAndClone } from '#templates/utils/mappers/mapAndClone';
import { CreateMapAndInsert } from '#templates/utils/mappers/mapAndInsert';
import { CreateMapAndPatch } from '#templates/utils/mappers/mapAndPatch';
import { CreateMapAndPatchString } from '#templates/utils/mappers/mapAndPatchString';
import { CreateMapAndUpdate } from '#templates/utils/mappers/mapAndUpdate';
import { CreateMapAndUpdateString } from '#templates/utils/mappers/mapAndUpdateString';
import { CreateSlugify } from '#templates/utils/slugify';
import { FileManager } from '#tools/fileManager';

export class CreateUtils {
  private readonly createConvertToMilliseconds: CreateConvertToMilliseconds;
  private readonly createGetExceptionOptions: CreateGetExceptionOptions;
  private readonly createMapAndUpdateString: CreateMapAndUpdateString;
  private readonly createMapAndPatchString: CreateMapAndPatchString;
  private readonly createErrorResponse: CreateErrorResponse;
  private readonly createConvertToCron: CreateConvertToCron;
  private readonly createDecimaAdjust: CreateDecimaAdjust;
  private readonly createCombinations: CreateCombinations;
  private readonly createMapAndUpdate: CreateMapAndUpdate;
  private readonly createMapAndInsert: CreateMapAndInsert;
  private readonly createMapAndPatch: CreateMapAndPatch;
  private readonly createMapAndClone: CreateMapAndClone;
  private readonly createIndexMapper: CreateIndexMapper;
  private readonly createJsonToXml: CreateJsonToXml;
  private readonly createErrorLog: CreateErrorLog;
  private readonly createSlugify: CreateSlugify;
  private readonly createBaseConfig: CreateBaseConfig;
  private readonly fileManager: FileManager;

  public constructor() {
    this.fileManager = FileManager.getInstance();
    this.createConvertToMilliseconds = new CreateConvertToMilliseconds();
    this.createMapAndUpdateString = new CreateMapAndUpdateString();
    this.createMapAndPatchString = new CreateMapAndPatchString();
    this.createGetExceptionOptions = new CreateGetExceptionOptions();
    this.createConvertToCron = new CreateConvertToCron();
    this.createErrorResponse = new CreateErrorResponse();
    this.createDecimaAdjust = new CreateDecimaAdjust();
    this.createCombinations = new CreateCombinations();
    this.createMapAndUpdate = new CreateMapAndUpdate();
    this.createMapAndInsert = new CreateMapAndInsert();
    this.createMapAndPatch = new CreateMapAndPatch();
    this.createIndexMapper = new CreateIndexMapper();
    this.createMapAndClone = new CreateMapAndClone();
    this.createJsonToXml = new CreateJsonToXml();
    this.createErrorLog = new CreateErrorLog();
    this.createSlugify = new CreateSlugify();
    this.createBaseConfig = new CreateBaseConfig();
  }

  public execute(): void {
    const basePath = this.fileManager.resolvePath(['src', 'utils']);
    const mappersPath = this.fileManager.resolvePath([basePath, 'mappers']);

    return this.fileManager.checkAndCreateMultiFile([
      [[mappersPath, 'index.ts'], this.createIndexMapper],
      [[mappersPath, 'mapAndCloneAttribute.ts'], this.createMapAndClone],
      [[mappersPath, 'mapAndInsertAttribute.ts'], this.createMapAndInsert],
      [[mappersPath, 'mapAndPatchAttribute.ts'], this.createMapAndPatch],
      [[mappersPath, 'mapAndPatchString.ts'], this.createMapAndPatchString],
      [[mappersPath, 'mapAndUpdateAttribute.ts'], this.createMapAndUpdate],
      [[mappersPath, 'mapAndUpdateString.ts'], this.createMapAndUpdateString],
      [[basePath, 'decimalAdjust.ts'], this.createDecimaAdjust],
      [
        [basePath, 'convertToMilliseconds.ts'],
        this.createConvertToMilliseconds,
      ],
      [[basePath, 'convertToCron.ts'], this.createConvertToCron],
      [[basePath, 'combinations.ts'], this.createCombinations],
      [[basePath, 'errorLog.ts'], this.createErrorLog],
      [[basePath, 'createErrorResponse.ts'], this.createErrorResponse],
      [[basePath, 'getExceptionOptions.ts'], this.createGetExceptionOptions],
      [[basePath, 'jsonToXml.ts'], this.createJsonToXml],
      [[basePath, 'slugify.ts'], this.createSlugify],
      [[basePath, 'baseConfig.ts'], this.createBaseConfig],
    ]);
  }
}
