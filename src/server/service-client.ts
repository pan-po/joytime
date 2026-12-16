import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { ActionError } from "@/server/action-error";

/**
 * Service-role client for Server Actions that have already authorised the
 * caller. Turns the missing-key error into a message the operator can act on.
 */
export function serviceClientOrError(feature: string): ReturnType<typeof createAdminClient> {
  try {
    return createAdminClient();
  } catch {
    throw new ActionError(`${feature} needs SUPABASE_SERVICE_ROLE_KEY in the server environment.`);
  }
}
