export const LIFECYCLE_STATUSES = ["discovery", "delivery", "complete"] as const;

export type LifecycleStatus = (typeof LIFECYCLE_STATUSES)[number];

export type LifecycleCounts = Record<LifecycleStatus, number>;

export function countProjectsByLifecycle(projects: { status: string | null }[]): LifecycleCounts {
  const counts: LifecycleCounts = { discovery: 0, delivery: 0, complete: 0 };
  for (const project of projects) {
    const status = project.status?.trim().toLowerCase();
    if (status && status in counts) counts[status as LifecycleStatus] += 1;
  }
  return counts;
}
