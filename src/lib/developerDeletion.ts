export type DeleteEligibility = "unverified" | "protected" | "allowed";
export function getDeleteEligibility(
    developerId: string,
    assignments: ReadonlyArray<{ developer_id: string }>,
    assignmentLoadError: string | null,
): DeleteEligibility {
    if (assignmentLoadError) return "unverified";
    return assignments.some((a) => a.developer_id === developerId)
        ? "protected"
        : "allowed";
}