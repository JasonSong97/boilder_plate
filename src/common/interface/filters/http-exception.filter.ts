import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

import { AppException } from '../../domain/errors/app.exception';
import { ErrorCode } from '../../domain/errors/error-code';

interface ErrorResponseBody {
  code: ErrorCode | string;
  message: string;
  path: string;
  statusCode: number;
  timestamp: string;
  details?: unknown;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();
    const body = this.toResponseBody(exception, request.path);

    response.status(body.statusCode).json(body);
  }

  private toResponseBody(exception: unknown, path: string): ErrorResponseBody {
    if (exception instanceof AppException) {
      return {
        code: exception.code,
        message: exception.message,
        statusCode: exception.statusCode,
        details: exception.details,
        path,
        timestamp: new Date().toISOString(),
      };
    }

    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      return {
        code: ErrorCode.VALIDATION_ERROR,
        message: this.getHttpExceptionMessage(response, exception.message),
        statusCode: exception.getStatus(),
        details: typeof response === 'object' ? response : undefined,
        path,
        timestamp: new Date().toISOString(),
      };
    }

    return {
      code: ErrorCode.INTERNAL_ERROR,
      message: 'Internal server error',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      path,
      timestamp: new Date().toISOString(),
    };
  }

  private getHttpExceptionMessage(response: string | object, fallback: string): string {
    if (typeof response === 'string') {
      return response;
    }

    if ('message' in response) {
      const message = response.message;
      if (Array.isArray(message)) {
        return message.join(', ');
      }

      if (typeof message === 'string') {
        return message;
      }
    }

    return fallback;
  }
}
