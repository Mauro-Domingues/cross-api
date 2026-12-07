export class CreateApp {
  public execute(): string {
    return `import 'dotenv/config';
import 'reflect-metadata';
import '@shared/container';
import 'express-async-errors';
import type { Express } from 'express';
import express, {
  json,
  // static as staticPath,
  urlencoded,
} from 'express';
import { serve, setup } from 'swagger-ui-express';
import cluster from 'node:cluster';
import { existsSync, truncateSync } from 'node:fs';
import { Server } from 'node:http';
import { cpus } from 'node:os';
import { resolve } from 'node:path';
import { appConfig } from '@config/app';
// import { encryptionConfig } from '@config/encryption'; // encryptionProvider
// import { storageConfig } from '@config/storage'; // storageProvider
import { corsHandler } from '@middlewares/corsHandler';
import { errorHandler } from '@middlewares/errorHandler';
import { parseParam } from '@middlewares/parseParam';
import { rateLimiter } from '@middlewares/rateLimiter';
import { setConnection } from '@middlewares/setConnection';
import { convertToMilliseconds } from '@utils/convertToMilliseconds';
import { routes } from '../routes';
import swaggerDocs from '../swagger.json';

export const app = new (class App {
  private readonly express: Express;

  public readonly server: Server;

  public constructor() {
    this.express = express();
    this.server = new Server(this.express);
    this.middlewares();
    this.staticRoutes();
    this.routes();
    this.errorHandlers();
    this.clearErrorLogs();
  }

  private middlewares(): void {
    this.express.use(setConnection);
    this.express.use(rateLimiter);
    this.express.use(corsHandler);
    this.express.use(json());
    this.express.use(urlencoded({ extended: true }));
    this.express.use(parseParam);
  }

  private staticRoutes(): void {
    this.express.use('/doc', serve, setup(swaggerDocs));
    // this.express.use('/uploads', staticPath(storageConfig.config.uploadsFolder)); // storageProvider
    // this.express.use('/jwks', staticPath(encryptionConfig.config.jwksPath)); // expose public key feature
  }

  private errorHandlers(): void {
    this.express.use(errorHandler);
  }

  private clearErrorLogs(): void {
    const errorsPath = resolve(__dirname, '..', 'assets', 'errors.log');

    const cleanerTimeout = setTimeout(() => {
      if (existsSync(errorsPath)) {
        truncateSync(errorsPath);
      }
      this.clearErrorLogs();
    }, convertToMilliseconds('15d'));

    this.server.on('close', () => clearInterval(cleanerTimeout));
  }

  private routes(): void {
    this.express.use(routes);
  }

  private setupWorkers(): void {
    Array.from({
      length: Math.min(appConfig.config.apiWorkers, cpus().length),
    }).forEach(() => {
      cluster.fork();
    });

    cluster.on('exit', () => {
      cluster.fork();
    });
  }

  public init(): void {
    if (appConfig.config.apiMode === 'production' && cluster.isPrimary) {
      this.setupWorkers();
    } else {
      this.server.listen(appConfig.config.apiPort, () => {
        console.log('🚀 Server started on port %s!', appConfig.config.apiPort);
      });
    }
  }
})();
`;
  }
}
