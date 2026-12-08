import Joi from "joi";
import { gymApi } from "@/api/client";
import { validateApiResponse, validateForm } from "@/lib/validation";
import type { SearchPeopleParams, SearchResult } from "@/types/search";

const searchParamsSchema = Joi.object({
  q: Joi.string().trim().min(2).max(50).required(),
  type: Joi.string().valid("all", "member", "trainer").default("all"),
  active_only: Joi.boolean().optional(),
  prefix_only: Joi.boolean().optional(),
  limit: Joi.number().integer().min(1).max(50).default(20),
  offset: Joi.number().integer().min(0).optional(),
}).required();

const searchResultSchema = Joi.object({
  type: Joi.string().valid("member", "trainer").required(),
  id: Joi.string().guid().required(),
  full_name: Joi.string().required(),
  phone: Joi.string().required(),
  email: Joi.string().email({ tlds: { allow: false } }).allow(null).required(),
  is_active: Joi.boolean().required(),
  specialization: Joi.string().optional(),
  experience_years: Joi.number().integer().min(0).optional(),
}).required();

const searchResultsSchema = Joi.array()
  .items(searchResultSchema.optional())
  .required();

export async function searchPeople(
  values: SearchPeopleParams,
): Promise<SearchResult[]> {
  const params = validateForm<SearchPeopleParams>(searchParamsSchema, values);
  const { data } = await gymApi.get<unknown>("/api/v1/search/", { params });
  return validateApiResponse<SearchResult[]>(
    searchResultsSchema,
    data,
    "Search",
  );
}
