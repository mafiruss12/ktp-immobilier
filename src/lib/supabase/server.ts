/**
 * @deprecated KTP Immobilier utilise Firebase uniquement.
 */
export async function createClient(): Promise<never> {
  throw new Error("Supabase n'est plus utilisé sur KTP Immobilier. Utilisez Firebase.");
}
