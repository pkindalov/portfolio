// Shared Supabase mock — imported via vi.mock('@/supabase')
import { vi } from "vitest";

export const mockAuthGetSession = vi.fn();
export const mockAuthSignIn = vi.fn();
export const mockAuthSignOut = vi.fn();
export const mockAuthOnStateChange = vi.fn();

export const mockFrom = vi.fn();
export const mockSelect = vi.fn();
export const mockEq = vi.fn();
export const mockMaybeSingle = vi.fn();
export const mockInsert = vi.fn();
export const mockUpdate = vi.fn();
export const mockDelete = vi.fn();
export const mockSingle = vi.fn();
export const mockLimit = vi.fn();

// Chainable query builder — each method returns `this` so calls can be chained
const queryBuilder = {
  select: mockSelect,
  eq: mockEq,
  maybeSingle: mockMaybeSingle,
  insert: mockInsert,
  update: mockUpdate,
  delete: mockDelete,
  single: mockSingle,
  limit: mockLimit,
};
Object.values(queryBuilder).forEach((fn) => fn.mockReturnValue(queryBuilder));

mockFrom.mockReturnValue(queryBuilder);

export const supabase = {
  auth: {
    getSession: mockAuthGetSession,
    signInWithPassword: mockAuthSignIn,
    signOut: mockAuthSignOut,
    onAuthStateChange: mockAuthOnStateChange,
  },
  from: mockFrom,
  storage: {
    from: vi.fn().mockReturnValue({
      upload: vi.fn().mockResolvedValue({ error: null }),
      remove: vi.fn().mockResolvedValue({ error: null }),
      list: vi.fn().mockResolvedValue({ data: [], error: null }),
      getPublicUrl: vi.fn().mockReturnValue({ data: { publicUrl: "https://example.com/img.webp" } }),
    }),
  },
};
