import Joi from "joi";
import { gymApi } from "@/lib/gym-api";
import { validateApiResponse, validateForm } from "@/lib/validation";

export type SearchResult = {
  type: "member" | "trainer";
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  is_active: boolean;
};

export type SearchPeopleParams = {
  q: string;
  type?: "all" | "member" | "trainer";
  limit?: number;
};

const searchParamsSchema = Joi.object({
  q: Joi.string().trim().min(2).max(50).required(),
  type: Joi.string().valid("all", "member", "trainer").default("all"),
  limit: Joi.number().integer().min(1).max(50).default(20),
}).required();

const searchResultSchema = Joi.object({
  type: Joi.string().valid("member", "trainer").required(),
  id: Joi.string().guid().required(),
  full_name: Joi.string().required(),
  phone: Joi.string().required(),
  email: Joi.string().email({ tlds: { allow: false } }).allow(null).required(),
  is_active: Joi.boolean().required(),
}).required();

const searchResultsSchema = Joi.array().items(searchResultSchema.optional()).required();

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
