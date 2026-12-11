/**
 * Capturas no estado exato dos quadros aprovados no Figma (página Painel, 2:81), para
 * conferência a olho. Roda só com `yarn test:matriz`; grava em test-results/matrix.
 */
import { expect, test, type Page } from "@playwright/test";
import {
  adoptionRequest,
  animal,
  campaign,
  fullOng,
  member,
  membership,
  session,
} from "../tests/factories";
import { mockApi, type Handlers } from "./mock";

test.skip(!process.env.MATRIZ, "só com yarn test:matriz");

const NOW = new Date("2026-12-11T12:00:00-03:00");
const ago = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString();

// Cor padrão da ONG: é a que os quadros desenham.
const patas = membership({ slug: "patas", name: "Patas do Vale", color: "#18181b" });
const me = session({
  name: "Maria Souza",
  email: "maria@ong.org",
  ongs: [
    patas,
    membership({ slug: "lar", name: "Lar dos Bigodes", color: "#18181b", role: "care" }),
    membership({ slug: "amigos", name: "Amigos do Bichinho", color: "#18181b", role: "finance" }),
  ],
});
const base = "/ongs/patas";
const auth: Handlers = { "GET /auth/me": { body: { data: me } } };

// Foto fictícia com o mesmo desenho do quadro: retângulo cinza 4:3.
const FOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="72"><rect width="96" height="72" fill="#f4f4f5"/><text x="48" y="40" font-family="sans-serif" font-size="12" text-anchor="middle" fill="#52525b">4:3</text></svg>',
)}`;
const foto = (id: string, cover = false) => ({
  id,
  url: FOTO,
  thumbnail_url: FOTO,
  alt: null,
  is_cover: cover,
});

const pet = (id: string, name: string, species: "dog" | "cat", age: string, extra = {}) =>
  animal({
    id,
    name,
    species,
    sex: "female",
    approximate_age: age,
    publication: "published",
    photos: [foto("f1", true), foto("f2")],
    ...extra,
  });

const mel = pet("a1", "Mel", "dog", "2 anos", {
  neutered: true,
  vaccinated: true,
  special_needs: "Nenhuma",
  temperament: "Dócil, convive bem com crianças e outros cães",
  story: "Resgatada de uma rua da cidade, está pronta para um lar.",
});

const animals = [
  mel,
  pet("a2", "Nina", "cat", "8 meses", { publication: "review" }),
  pet("a3", "Thor", "dog", "5 anos"),
  pet("a4", "Luna", "cat", "1 ano", { status: "adopted" }),
  pet("a5", "Bidu", "dog", "3 anos", { publication: "review" }),
];
const list: Handlers = {
  ...auth,
  [`GET ${base}/animals`]: { body: { data: animals, next_cursor: "c2", total: 27 } },
};

const pedidos = [
  adoptionRequest({ id: "p1", name: "João Pereira", animal_name: "Mel", created_at: ago(5) }),
  adoptionRequest({
    id: "p2",
    name: "Ana Lima",
    animal_name: "Nina",
    status: "contacted",
    created_at: ago(3),
  }),
  adoptionRequest({
    id: "p3",
    name: "Carlos Dias",
    animal_name: "Thor",
    status: "approved",
    created_at: ago(1),
  }),
];

type Screen = {
  name: string;
  path: string;
  api: Handlers;
  /** Leva a tela ao estado desenhado; termina com algo visível. */
  ready: (page: Page) => Promise<void>;
};

const heading = (name: string) => async (page: Page) => {
  await expect(page.getByRole("heading", { name, exact: true }).first()).toBeVisible();
};

const screens: Screen[] = [
  { name: "T01", path: "/entrar", api: {}, ready: heading("Entrar") },
  {
    name: "T02",
    path: "/convite#token-ficticio",
    api: {
      "POST /auth/invitations/show": {
        body: {
          data: {
            ong_name: "Patas do Vale",
            email: "convidada@ong.org",
            role: "care",
            needs_password: true,
          },
        },
      },
    },
    ready: async (page) => {
      await page.getByLabel("Nome", { exact: true }).fill("Maria Souza");
      await page.getByLabel("Senha", { exact: true }).fill("senha-1234");
      await page.getByLabel("Confirmar senha").fill("senha-1234");
      await page.locator(":focus").blur();
    },
  },
  { name: "T03", path: "/", api: auth, ready: heading("Escolha a ONG") },
  { name: "T04", path: "/patas/animais", api: list, ready: heading("Animais") },
  {
    name: "T05",
    path: "/patas/animais/a1",
    api: {
      ...auth,
      [`GET ${base}/animals/a1`]: { body: { data: { ...mel, publication: "draft" } } },
    },
    ready: heading("Editar animal"),
  },
  {
    name: "T06a",
    path: "/patas/analise",
    api: {
      ...auth,
      [`GET ${base}/animals`]: {
        body: {
          data: animals.slice(0, 3).map((item) => ({ ...item, publication: "review" })),
          next_cursor: null,
          total: 3,
        },
      },
    },
    ready: async (page) => {
      await expect(page.getByRole("link", { name: /Thor/ })).toBeVisible();
    },
  },
  {
    name: "T06b",
    path: "/patas/analise/a1",
    api: {
      ...auth,
      [`GET ${base}/animals/a1`]: { body: { data: { ...mel, publication: "review" } } },
    },
    ready: heading("Decisão"),
  },
  {
    name: "T07a",
    path: "/patas/interessados",
    api: {
      ...auth,
      [`GET ${base}/adoption-requests`]: { body: { data: pedidos, next_cursor: "c2", total: 27 } },
    },
    ready: async (page) => {
      await expect(page.getByRole("link", { name: /Carlos Dias/ })).toBeVisible();
    },
  },
  {
    name: "T07b",
    path: "/patas/interessados/p1",
    api: {
      ...auth,
      [`GET ${base}/adoption-requests/p1`]: {
        body: { data: { ...pedidos[0], phone: "41900000000" } },
      },
      [`GET ${base}/animals/a1`]: { body: { data: mel } },
    },
    ready: async (page) => {
      await page.getByLabel("Situação").selectOption("contacted");
      await page.getByLabel("Anotação").fill("Ligar à tarde. Mora em casa com quintal.");
      await page.locator(":focus").blur();
    },
  },
  {
    name: "T08",
    path: "/patas/interessados/titular",
    api: {
      ...auth,
      [`POST ${base}/adoption-requests/search`]: {
        body: {
          data: [
            pedidos[0],
            adoptionRequest({
              id: "p9",
              name: "João Pereira",
              animal_name: "Thor",
              status: "rejected",
              created_at: ago(92),
            }),
          ],
        },
      },
    },
    ready: async (page) => {
      await page.getByLabel("Telefone do titular").fill("(41) 90000-0000");
      await page.getByRole("button", { name: "Buscar" }).click();
      await heading("2 pedidos deste telefone")(page);
      await page.locator(":focus").blur();
    },
  },
  {
    name: "T09",
    path: "/patas/pessoas",
    api: {
      ...auth,
      [`GET ${base}/members`]: {
        body: {
          data: [
            member({ name: "Maria Souza", email: "maria@ong.org" }),
            member({ id: "m2", name: "Pedro Alves", email: "pedro@ong.org", role: "care" }),
            member({ id: "m3", name: "Lia Castro", email: "lia@ong.org", role: "finance" }),
          ],
        },
      },
      [`GET ${base}/invitations`]: {
        body: {
          data: [{ id: "i1", email: "convidada@ong.org", role: "care", expires_at: ago(-5) }],
        },
      },
    },
    ready: async (page) => {
      await expect(page.getByText("convidada@ong.org", { exact: true })).toBeVisible();
    },
  },
  {
    name: "T10",
    path: "/patas/marca",
    api: {
      ...auth,
      [`GET ${base}`]: {
        body: {
          data: fullOng({
            slug: "patas",
            name: "Patas do Vale",
            color: "#2F7D5B",
            logo_url: FOTO,
            whatsapp: "5541900000000",
            privacy_email: "privacidade@ong.org",
          }),
        },
      },
    },
    ready: async (page) => {
      await expect(page.getByLabel("Nome da ONG")).toHaveValue("Patas do Vale");
    },
  },
  {
    name: "T11",
    path: "/patas/pix",
    api: {
      ...auth,
      [`GET ${base}`]: {
        body: {
          data: fullOng({
            slug: "patas",
            pix_key: "00.000.000/0000-00",
            pix_key_type: "cnpj",
          }),
        },
      },
      [`GET ${base}/pix/changes`]: {
        body: {
          data: [
            {
              user_name: "Maria Souza",
              previous_key: "00000000-0000-4000-8000-000000000000",
              new_key: "00.000.000/0000-00",
              created_at: "2026-12-02T12:00:00Z",
            },
            {
              user_name: "Lia Castro",
              previous_key: null,
              new_key: "00000000-0000-4000-8000-000000000000",
              created_at: "2026-08-15T12:00:00Z",
            },
          ],
        },
      },
    },
    ready: heading("Histórico de trocas"),
  },
  {
    name: "T12",
    path: "/patas/campanhas",
    api: {
      ...auth,
      [`GET ${base}/campaigns`]: {
        body: {
          data: [
            campaign({ title: "Ração de inverno", description: null, goal_cents: 500000 }),
            campaign({
              id: "c2",
              title: "Castrações",
              description: null,
              raised_cents: 180000,
            }),
            campaign({
              id: "c3",
              title: "Reforma do abrigo",
              description: null,
              goal_cents: 800000,
              raised_cents: 800000,
              active: false,
            }),
          ],
        },
      },
    },
    ready: heading("Reforma do abrigo"),
  },
  { name: "T13", path: "/recuperar-senha", api: {}, ready: heading("Recuperar senha") },
  { name: "T14", path: "/nova-senha#token-ficticio", api: {}, ready: heading("Nova senha") },
];

const VIEWS = [
  { id: "L", width: 1440, height: 900, colorScheme: "light" },
  { id: "D", width: 1440, height: 900, colorScheme: "dark" },
  { id: "P390", width: 390, height: 844, colorScheme: "light" },
  { id: "P320", width: 320, height: 844, colorScheme: "light" },
] as const;

// No escuro, os quadros usam a Marca Padrão (acento claro), que não é uma cor de ONG:
// a captura aplica os mesmos valores. A prévia da tela Marca fica como o app desenha.
const PADRAO_ESCURO = `.ong-brand:not([data-testid^="previa"]) {
  --accent: #fafafa; --accent-hover: #c3c3c3; --accent-pressed: #aaaaaa; --accent-soft: #3b3b3b;
  --accent-border: #fafafa; --accent-text: #fafafa; --accent-foreground: #0a0a0a; --focus-ring: #fafafa;
}`;

async function capture(page: Page, file: string, fullPage = true) {
  // O ponteiro parado sobre um botão desenharia o estado hover.
  await page.mouse.move(0, 0);
  if (await page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches)) {
    await page.addStyleTag({ content: PADRAO_ESCURO });
    // Espera a transição de cor dos botões terminar.
    await page.waitForTimeout(300);
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect.soft(overflow, `rolagem horizontal em ${file}`).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `test-results/matrix/${file}.png`, fullPage });
}

for (const view of VIEWS) {
  test.describe(view.id, () => {
    test.use({
      viewport: { width: view.width, height: view.height },
      colorScheme: view.colorScheme,
    });

    for (const screen of screens) {
      test(`${screen.name} ${view.id}`, async ({ page }) => {
        await page.clock.setFixedTime(NOW);
        await mockApi(page, screen.api);
        await page.goto(screen.path);
        await screen.ready(page);
        await page.evaluate(() => document.fonts.ready);
        await capture(page, `${screen.name}-${view.id}`);
      });
    }

    test(`T15 ${view.id}`, async ({ page }) => {
      await page.clock.install({ time: NOW });
      await mockApi(page, {
        ...list,
        "GET /auth/me": { body: { data: { ...me, expires_in_seconds: 600 } } },
      });
      await page.goto("/patas/animais");
      await heading("Animais")(page);
      await page.clock.fastForward("05:00");
      await expect(page.getByRole("alertdialog")).toBeVisible();
      await capture(page, `T15-${view.id}`, false);
    });
  });
}

// A gaveta aberta tem quadro no telefone e no tablet, claro e escuro.
for (const colorScheme of ["light", "dark"] as const) {
  for (const width of [768, 390, 320]) {
    test(`menu ${width} ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width, height: width === 768 ? 1024 : 844 });
      await mockApi(page, list);
      await page.goto("/patas/animais");
      await page.getByRole("button", { name: "Abrir menu" }).click();
      await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
      await capture(page, `menu-${width}-${colorScheme}`, false);
    });
  }
}
