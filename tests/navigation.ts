import { vi } from "vitest";

export const navigation = {
  pathname: "/",
  params: {} as Record<string, string | string[]>,
  search: new URLSearchParams(),
  router: { push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn() },
  reset() {
    this.pathname = "/";
    this.params = {};
    this.search = new URLSearchParams();
    Object.values(this.router).forEach((fn) => fn.mockReset());
  },
};

export const mockModule = {
  useRouter: () => navigation.router,
  usePathname: () => navigation.pathname,
  useParams: () => navigation.params,
  useSearchParams: () => navigation.search,
};
