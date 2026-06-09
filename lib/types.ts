/**
 * Standardized response shape for all Server Actions and REST API routes.
 * Ensures predictable error handling and data flow across the application.
 */
export type ActionResponse<T = void> = 
  | { success: true; data: T } 
  | { success: false; error: string; code?: string };
