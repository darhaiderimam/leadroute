import type { LeadInput } from "./types";

export class LeadValidator {
  validate(input: LeadInput): string[] {
    const errors: string[] = [];

    const name = String(input.name ?? "").trim();
    if (name === "") {
      errors.push("name is required");
    } else if ([...name].length > 200) {
      errors.push("name must be 200 characters or fewer");
    }

    const email = String(input.email ?? "").trim();
    if (email === "") {
      errors.push("email is required");
    } else if (!isValidEmail(email)) {
      errors.push("email is invalid");
    }

    const source = String(input.source ?? "").trim();
    if (source === "") {
      errors.push("source is required");
    } else if ([...source].length > 100) {
      errors.push("source must be 100 characters or fewer");
    }

    if (input.phone !== undefined && input.phone !== null && input.phone !== "") {
      const phone = String(input.phone).replace(/[^\d+]/g, "");
      if (phone.length < 7 || phone.length > 20) {
        errors.push("phone looks invalid");
      }
    }

    if (typeof input.campaign === "string" && [...input.campaign].length > 200) {
      errors.push("campaign must be 200 characters or fewer");
    }

    if (typeof input.message === "string" && [...input.message].length > 5000) {
      errors.push("message must be 5000 characters or fewer");
    }

    if (input.metadata !== undefined && (typeof input.metadata !== "object" || input.metadata === null || Array.isArray(input.metadata))) {
      errors.push("metadata must be an object");
    }

    return errors;
  }
}

function isValidEmail(email: string): boolean {
  // Practical validation aligned with FILTER_VALIDATE_EMAIL intent
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
