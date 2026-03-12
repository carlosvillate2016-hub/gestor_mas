
// SUPABASE DISCONNECTED - MIGRATED TO MYSQL
const noop = async () => ({ data: null, error: null });
const chain = () => ({
  select: chain, insert: noop, update: chain, upsert: noop, delete: chain,
  eq: chain, single: noop, maybeSingle: noop, order: chain, limit: chain
});

export const supabase = {
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    getUser: async () => ({ data: { user: null }, error: null }),
    signOut: noop,
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } })
  },
  from: chain
} as any;
