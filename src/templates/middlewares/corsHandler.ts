export class CreateCorsHandler {
  public execute(): string {
    return `import cors from 'cors';
import type { NextFunction, Request, Response } from 'express';
import { unless } from 'express-unless';
import { corsConfig } from '@config/cors';
import { getExceptionOptions } from '@utils/getExceptionOptions';

export const corsHandler = Object.assign(
  (request: Request, response: Response, next: NextFunction) =>
    cors(corsConfig)(request, response, next),
  { unless },
).unless(
  getExceptionOptions({
    paths: [
      {
        url: '/health',
        methods: ['GET'],
      },
    ],
  }),
);
`;
  }
}
