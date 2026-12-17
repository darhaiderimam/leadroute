import { describe, expect, it } from "vitest";
import { leadFromInput } from "@/lib/lead";
import { LeadValidator } from "@/lib/LeadValidator";

describe("LeadValidator", () => {
  const validator = new LeadValidator();

  it("accepts a valid lead", () => {
    const errors = validator.validate({
      name: "Alex",
      email: "alex@example.com",
      source: "google",
      campaign: "brand-q1",
      phone: "+15551234567",
    });
    expect(errors).toEqual([]);
  });

  it("requires name, email, and source", () => {
    const errors = validator.validate({});
    expect(errors).toContain("name is required");
    expect(errors).toContain("email is required");
    expect(errors).toContain("source is required");
  });

  it("rejects invalid email", () => {
    const errors = validator.validate({
      name: "Alex",
      email: "not-an-email",
      source: "meta",
    });
    expect(errors).toContain("email is invalid");
  });

  it("normalizes lead input and utm fields", () => {
    const lead = leadFromInput({
      name: " Sam ",
      email: "Sam@Example.COM",
      source: "Newsletter",
      utm_source: "email",
      utm: { medium: "nurture" },
      metadata: { page: "/blog" },
    });

    expect(lead.name).toBe("Sam");
    expect(lead.email).toBe("sam@example.com");
    expect(lead.source).toBe("newsletter");
    expect(lead.utm.utm_source).toBe("email");
    expect(lead.utm.utm_medium).toBe("nurture");
    expect(lead.metadata.page).toBe("/blog");
    expect(lead.id).not.toBe("");
  });
});
