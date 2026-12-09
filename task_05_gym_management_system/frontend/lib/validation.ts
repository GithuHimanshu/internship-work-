import Joi from "joi";

export const personNameSchema = Joi.string()
  .trim()
  .min(1)
  .max(100)
  .pattern(/^[\p{L}]+(?:[ '\u{2019}.-][\p{L}]+)*$/u)
  .messages({
    "string.pattern.base":
      "Use letters with spaces, apostrophes, periods, or hyphens only.",
  });

export const specializationSchema = Joi.string()
  .trim()
  .min(2)
  .max(100)
  .pattern(/^[\p{L}]+(?:[ \u{2019}'.&/+-]+[\p{L}]+)*$/u)
  .messages({
    "string.pattern.base":
      "Use text only; numbers are not allowed in specialization.",
  });

export const phoneNumberSchema = Joi.string()
  .trim()
  .pattern(/^\+?[0-9\s().-]{7,20}$/)
  .custom((value, helpers) => {
    const digits = value.replace(/\D/g, "").length;
    if (digits < 7 || digits > 15) {
      return helpers.error("string.phoneDigits");
    }
    return value;
  })
  .messages({
    "string.pattern.base": "Enter a valid phone number.",
    "string.phoneDigits": "Phone number must contain 7 to 15 digits.",
  });

export const birthDateSchema = Joi.string()
  .isoDate()
  .allow(null)
  .custom((value, helpers) => {
    if (typeof value !== "string") return value;
    const now = new Date();
    const today = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");
    return value > today ? helpers.error("date.future") : value;
  })
  .messages({
    "date.future": "Date of birth cannot be in the future.",
  });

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
