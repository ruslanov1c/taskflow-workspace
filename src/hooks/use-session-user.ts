import { getRouteApi } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { profileQueryOptions } from "@/lib/task-queries";

const gate = getRouteApi("/_authenticated");

/** The signed-in person, as resolved by the /_authenticated gate. */
export function useSessionUser() {
  const { user } = gate.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileQueryOptions);
  const displayName = profile.displayName || user.email.split("@")[0] || "You";
  return { ...user, displayName };
}
