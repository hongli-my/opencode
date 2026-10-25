import path from "path"

const PROFILE_DIR = "profiles"

export function valid(value: string | undefined) {
  if (!value) return false
  // Reject path separators and traversal so a profile name can never escape profiles/.
  if (value.includes("/")) return false
  if (value.includes("\\")) return false
  if (value.includes("..")) return false
  return true
}

export function name() {
  const value = process.env.OPENCODE_PROFILE
  return valid(value) ? value : undefined
}

export function active() {
  return name() !== undefined
}

// Returns the subdirectory for a profile, or empty string when no profile is given.
export function subdir(profile = name()) {
  return profile ? path.join(PROFILE_DIR, profile) : ""
}

// Wraps a base path with the profile subdirectory when a profile is active.
export function wrap(base: string, profile = name()) {
  const sub = subdir(profile)
  return sub ? path.join(base, sub) : base
}

export function profilesDir(base: string) {
  return path.join(base, PROFILE_DIR)
}

export * as Profile from "./profile.js"
