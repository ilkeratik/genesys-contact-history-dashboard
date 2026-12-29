import { describe, expect, it } from "vitest";
import {
  formatChannel,
  formatCompactSec,
  formatDurationMs,
  formatSeconds,
  fullName,
  initials,
  maskAccountCode,
  maskEmail,
  maskPhone,
} from "../utils/format";

describe("format utilities", () => {
  it("formats durations cleanly", () => {
    expect(formatDurationMs(390_000)).toBe("6m 30s");
    expect(formatDurationMs(0)).toBe("—");
    expect(formatDurationMs(undefined)).toBe("—");

    expect(formatCompactSec(74_000)).toBe("1:14");
    expect(formatCompactSec(0)).toBe("0:00");

    expect(formatSeconds(45)).toBe("45s");
    expect(formatSeconds(125)).toBe("2m 05s");
    expect(formatSeconds(-1)).toBe("—");
  });

  it("formats names, initials, and channels", () => {
    expect(fullName("Sofia", "Mendes")).toBe("Sofia Mendes");
    expect(fullName(undefined, undefined)).toBe("Unnamed Contact");
    expect(initials("Sofia Mendes")).toBe("SM");
    expect(initials("Ilker Atik Jr")).toBe("IA");

    expect(formatChannel("call")).toBe("Voice");
    expect(formatChannel("VOICE")).toBe("Voice");
    expect(formatChannel("chat")).toBe("Chat");
    expect(formatChannel("email")).toBe("Email");
    expect(formatChannel("message")).toBe("Message");
  });

  it("masks sensitive customer contact values", () => {
    expect(maskEmail("sofia.mendes@acme-enterprise.eu")).toBe("s•••@acme-enterprise.eu");
    expect(maskEmail("invalid")).toBe("••••");
    expect(maskPhone("+351 21 049 8821")).toBe("+351 ••• ••• 8821");
    expect(maskAccountCode("AC-8821")).toBe("••-8821");
  });
});
