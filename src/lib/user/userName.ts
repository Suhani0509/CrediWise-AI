/**
 * User display name validation, resolution, and greeting utilities.
 * Follows strict rules:
 * - Never display student IDs, roll numbers, alphanumeric slugs with digits (e.g. e23cseu1347).
 * - Never display email addresses or UUIDs.
 * - Prioritizes:
 *   1. Profile full name (if valid human name)
 *   2. Supabase Auth user metadata (if valid human name)
 *   3. "Welcome back!" fallback
 */

/**
 * Checks whether a candidate string is a plausible human name.
 * Rejects UUIDs, email addresses, student IDs/roll numbers (containing digits),
 * and dummy placeholder values.
 */
export function isValidHumanName(candidate?: string | null): boolean {
  if (!candidate || typeof candidate !== "string") return false;
  const trimmed = candidate.trim();
  if (trimmed.length < 2) return false;

  // Reject email addresses
  if (trimmed.includes("@")) return false;

  // Reject UUIDs
  if (
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
      trimmed
    )
  ) {
    return false;
  }

  // Reject student IDs, roll numbers, or usernames containing digits (e.g. e23cseu1347, 21bce1002)
  if (/\d/.test(trimmed)) return false;

  // Reject common dummy placeholders
  const lower = trimmed.toLowerCase();
  const placeholders = [
    "user",
    "member",
    "crediwise member",
    "verified member",
    "null",
    "undefined",
    "anonymous",
    "test",
    "admin",
  ];
  if (placeholders.includes(lower)) return false;

  return true;
}

/**
 * Resolves a valid human display name according to the priority:
 * 1. Profile full name
 * 2. Supabase Auth metadata full_name or name
 * 3. null (fallback to "Welcome back!")
 */
export function resolveDisplayName(
  profileFullName?: string | null,
  metadataFullName?: string | null
): string | null {
  if (isValidHumanName(profileFullName)) {
    return profileFullName!.trim();
  }
  if (isValidHumanName(metadataFullName)) {
    return metadataFullName!.trim();
  }
  return null;
}

/**
 * Extracts a first name from a full name string, or returns the string if single token.
 */
export function extractFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  const parts = trimmed.split(/\s+/);
  return parts[0] || trimmed;
}

export interface PersonalizedGreeting {
  timeGreeting: string; // "Good morning" | "Good afternoon" | "Good evening"
  headline: string; // e.g. "Good evening, Suhani!" or "Good evening! Welcome back!"
  firstName: string | null;
  fullName: string | null;
}

/**
 * Generates a personalized greeting based on the user's local time.
 * Before 12:00 -> "Good morning"
 * 12:00 - 17:00 -> "Good afternoon"
 * 17:00 onwards -> "Good evening"
 *
 * If a valid name is present: "Good evening, Suhani!"
 * Fallback priority 3 (no valid name): "Good evening! Welcome back!"
 */
export function getPersonalizedGreeting(
  name?: string | null,
  date: Date = new Date()
): PersonalizedGreeting {
  const hours = date.getHours();
  let timeGreeting = "Good evening";
  if (hours < 12) {
    timeGreeting = "Good morning";
  } else if (hours < 17) {
    timeGreeting = "Good afternoon";
  }

  const validName = isValidHumanName(name) ? name!.trim() : null;

  if (validName) {
    const firstName = extractFirstName(validName);
    return {
      timeGreeting,
      headline: `${timeGreeting}, ${firstName}!`,
      firstName,
      fullName: validName,
    };
  }

  return {
    timeGreeting,
    headline: `${timeGreeting}! Welcome back!`,
    firstName: null,
    fullName: null,
  };
}
