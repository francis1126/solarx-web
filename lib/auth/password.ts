import bcrypt from "bcryptjs";

/**
 * Hashes a plain text password using bcryptjs with a cost factor of 10.
 *
 * @param plain - The plain text password
 * @returns The hashed password
 */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

/**
 * Verifies a plain text password against a bcryptjs hash.
 *
 * @param plain - The plain text password
 * @param hash - The hashed password to compare against
 * @returns True if the password matches, false otherwise
 */
export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
