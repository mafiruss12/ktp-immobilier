import { createAdminClient } from "@/lib/supabase/admin";

const DEFAULT_MAX = 5;
const DEFAULT_WINDOW_MIN = 15;

export async function checkLoginRateLimit(identifier: string): Promise<
  { allowed: true; remaining: number } | { allowed: false; retryAfterMin: number }
> {
  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return { allowed: true, remaining: DEFAULT_MAX }; // si pas de service role, ne bloque pas tout le site
  }

  const windowMin = DEFAULT_WINDOW_MIN;
  const max = DEFAULT_MAX;
  const since = new Date(Date.now() - windowMin * 60 * 1000).toISOString();

  const { data, error } = await admin
    .from("login_attempts")
    .select("id, success, created_at")
    .eq("identifier", identifier.toLowerCase())
    .gte("created_at", since)
    .order("created_at", { ascending: false });

  if (error) return { allowed: true, remaining: max };

  const failures = (data || []).filter((a) => !a.success).length;
  if (failures >= max) {
    return { allowed: false, retryAfterMin: windowMin };
  }
  return { allowed: true, remaining: max - failures };
}

export async function recordLoginAttempt(identifier: string, success: boolean, ipHash?: string) {
  try {
    const admin = createAdminClient();
    await admin.from("login_attempts").insert({
      identifier: identifier.toLowerCase(),
      success,
      ip_hash: ipHash || null,
    });
  } catch {
    /* ignore */
  }
}
