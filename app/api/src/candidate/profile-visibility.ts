export const visibilitySelect = {
  isPublic: true,
  hideFromEmployers: true,
} as const;

export function profileVisible(
  profile: { isPublic: boolean; hideFromEmployers: boolean } | null,
) {
  return profile?.isPublic === true && profile.hideFromEmployers === false;
}
