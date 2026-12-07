export function withPlatformAdminClaim(existingClaims) {
  const claims =
    existingClaims && typeof existingClaims === "object" ? existingClaims : {};
  return { ...claims, platformAdmin: true };
}
