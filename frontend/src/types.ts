export type User = {
  id: number;
  email: string;
  is_premium: boolean;
  created_at: string;
};

export type TaskResult = {
  message: string;
  data: Record<string, unknown> | null;
};

export type UserLog = {
  id: number;
  action: string;
  message: string;
  created_at: string;
};
