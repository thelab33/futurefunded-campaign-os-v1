export type StudioAccessChange = "revoked" | "role-changed";

export function isStudioAccessDenied(response: Response): boolean {
  return response.status === 401 || response.status === 403;
}
