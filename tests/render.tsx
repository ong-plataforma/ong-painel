import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SWRConfig } from "swr";

/** Renderiza com cache limpo, para um teste não ver dado do outro. */
export function renderWithApi(ui: React.ReactElement) {
  return {
    user: userEvent.setup(),
    ...render(
      <SWRConfig
        value={{ provider: () => new Map(), shouldRetryOnError: false, dedupingInterval: 0 }}
      >
        {ui}
      </SWRConfig>,
    ),
  };
}
