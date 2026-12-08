export type SearchResult = {
  type: "member" | "trainer";
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  is_active: boolean;
  specialization?: string;
  experience_years?: number;
};

export type SearchPeopleParams = {
  q: string;
  type?: "all" | "member" | "trainer";
  active_only?: boolean;
  prefix_only?: boolean;
  limit?: number;
  offset?: number;
};
