export type Trainer = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  specialization: string;
  experience_years: number;
  gender: string | null;
  date_of_birth: string | null;
  emergency_contact: string | null;
  joining_date: string;
  is_active: boolean;
  deleted_at: string | null;
};

export type TrainerMember = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  is_active: boolean;
  joined_at?: string | null;
};

export type TrainerCreateInput = {
  full_name: string;
  phone: string;
  email: string;
  password: string;
  specialization: string;
  experience_years: number;
  gender?: string | null;
  date_of_birth?: string | null;
  emergency_contact?: string | null;
};

export type TrainerUpdateInput = Partial<
  Omit<TrainerCreateInput, "password">
> & {
  is_active?: boolean;
};

export type TrainerSelfUpdateInput = Partial<
  Pick<
    TrainerCreateInput,
    | "full_name"
    | "phone"
    | "specialization"
    | "experience_years"
    | "gender"
    | "date_of_birth"
    | "emergency_contact"
  >
>;

export type TrainerSelfProfile = Trainer;

export type TrainerListParams = {
  limit?: number;
  offset?: number;
};

export type TrainerListResponse = {
  message: string;
  data: Trainer[];
  total_count: number;
};
