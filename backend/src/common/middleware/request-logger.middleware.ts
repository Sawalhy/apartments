import { Logger } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

/**
 * Minimal structured request logging: method, path, status, duration.
 * Implemented as a plain Express middleware (it needs no DI) and registered
 * once in main.ts.
 */
export function requestLogger() {
  const logger = new Logger('HTTP');

  return (request: Request, response: Response, next: NextFunction): void => {
    const startedAt = Date.now();

    response.on('finish', () => {
      const line = `${request.method} ${request.originalUrl} ${response.statusCode} ${Date.now() - startedAt}ms`;

      if (response.statusCode >= 500) {
        logger.error(line);
      } else if (response.statusCode >= 400) {
        logger.warn(line);
      } else {
        logger.log(line);
      }
    });

    next();
  };
}
