export type TrainerSummary = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  specialization: string;
  experience_years: number;
};

export type Member = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  gender: string | null;
  date_of_birth: string | null;
  address: string | null;
  emergency_contact: string | null;
  joined_at: string;
  is_active: boolean;
  deleted_at: string | null;
  trainer_id: string | null;
  trainer: TrainerSummary | null;
};

export type MemberCreateInput = {
  full_name: string;
  phone: string;
  email?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  address?: string | null;
  emergency_contact?: string | null;
  trainer_id?: string | null;
};

export type MemberUpdateInput = Partial<MemberCreateInput> & {
  is_active?: boolean;
};

export type MemberSelfUpdateInput = {
  full_name?: string;
  phone?: string;
  gender?: string | null;
  date_of_birth?: string | null;
  address?: string | null;
  emergency_contact?: string | null;
};

export type MemberListParams = {
  limit?: number;
  offset?: number;
};
