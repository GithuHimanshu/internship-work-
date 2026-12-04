import Joi from "joi";

export class FormValidationError extends Error {
  constructor(readonly fieldErrors: Record<string, string>) {
    super("Please check the form.");
    this.name = "FormValidationError";
  }
}

export function validateForm<T>(
  schema: Joi.Schema,
  values: unknown,
): T {
  const { error, value } = schema.validate(values, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const fieldErrors: Record<string, string> = {};
    for (const detail of error.details) {
      const field = String(detail.path[0] ?? "form");
      if (!fieldErrors[field]) {
        fieldErrors[field] = detail.message;
      }
    }
    throw new FormValidationError(fieldErrors);
  }

  return value as T;
}

export function validateApiResponse<T>(
  schema: Joi.Schema,
  payload: unknown,
  resourceName: string,
): T {
  const { error, value } = schema.validate(payload, {
    abortEarly: false,
    allowUnknown: false,
  });
  if (error) {
    throw new Error(`${resourceName} response has an unexpected format.`);
  }
  return value as T;
}
