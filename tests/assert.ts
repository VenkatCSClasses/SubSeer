import { expect } from "vitest";

export function assertEquals(actual: unknown, expected: unknown) {
  expect(actual).toEqual(expected);
}

export function assertExists(value: unknown) {
  expect(value).toBeDefined();
}

export function assertStringIncludes(actual: string, expected: string) {
  expect(actual).toContain(expected);
}

export async function assertRejects(action: () => unknown | Promise<unknown>) {
  await expect(action()).rejects.toThrow();
}