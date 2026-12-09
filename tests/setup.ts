import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { forgetSession, setUnauthorizedHandler } from "@/lib/api/client";
import { navigation } from "./navigation";
import { server } from "./server";

vi.mock("next/navigation", () => import("./navigation").then((m) => m.mockModule));

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));

afterEach(() => {
  cleanup();
  server.resetHandlers();
  navigation.reset();
  forgetSession();
  setUnauthorizedHandler(null);
  document.cookie = "XSRF-TOKEN=; max-age=0";
});

afterAll(() => server.close());
