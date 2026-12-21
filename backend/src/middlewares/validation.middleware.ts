import type { FastifyReply, FastifyRequest } from "fastify";
import type { ZodType } from "zod";

type ValidationTarget = {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
};

/**
 * Parses request parts with Zod before the route handler runs.
 * Invalid input throws ZodError, which the error handler returns as 400.
 */
export function validate(schemas: ValidationTarget) {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    if (schemas.body) {
      request.body = schemas.body.parse(request.body);
    }
    if (schemas.query) {
      request.query = schemas.query.parse(request.query);
    }
    if (schemas.params) {
      request.params = schemas.params.parse(request.params);
    }
  };
}
