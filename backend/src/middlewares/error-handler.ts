import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";
import { AppError } from "../utils/response/error.response";

/**
 * OrderKing API error format: { statusCode, error, message }
 * Every failed request is logged with its method, route, and status code.
 */
export function errorHandler(
  err: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const logFailure = (statusCode: number) => {
    request.log.error(
      { err, method: request.method, route: request.url, statusCode },
      "request failed",
    );
  };

  if (err instanceof ZodError) {
    logFailure(400);
    return reply.status(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: err.issues.map((issue) => issue.message).join("; ") || "Validation failed",
    });
  }

  if (err instanceof AppError) {
    logFailure(err.statusCode);
    return reply.status(err.statusCode).send({
      statusCode: err.statusCode,
      error: err.error,
      message: err.message,
    });
  }

  const statusCode =
    "statusCode" in err && typeof err.statusCode === "number"
      ? err.statusCode
      : 500;

  logFailure(statusCode);
  return reply.status(statusCode).send({
    statusCode,
    error: statusCode === 500 ? "Internal Server Error" : "Error",
    message: statusCode === 500 ? "Something went wrong" : err.message || "Something went wrong",
  });
}
