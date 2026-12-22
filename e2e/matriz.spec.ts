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

// Logo provisório dos quadros (74:21985): um quadrado liso, escuro no claro e claro no escuro.
const LOGO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><style>rect{fill:#18181b}@media (prefers-color-scheme:dark){rect{fill:#fafafa}}</style><rect width="24" height="24"/></svg>',
)}`;

// Cor padrão da ONG: é a que os quadros desenham.
const patas = membership({
  slug: "patas",
  name: "Patas do Vale",
  color: "#18181b",
  logo_url: LOGO,
});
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
            color: "#18181b",
            logo_url: null,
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

// Estados e diálogos desenhados na página de componentes (2:80, quadros "Estados").
type State = Omit<Screen, "ready"> & {
  act?: (page: Page) => Promise<void>;
  /** Texto que prova que o estado apareceu. */
  see: string;
  /** Rota que nunca responde: segura a tela carregando. */
  hang?: string;
};

const fail = (status: number, extra = {}) => ({ status, body: { message: "Falhou", ...extra } });
const click = (page: Page, name: string | RegExp) =>
  page
    .getByRole("button", { name, exact: typeof name === "string" })
    .first()
    .click();
const confirm = (page: Page, name: string) =>
  page.getByRole("alertdialog").getByRole("button", { name, exact: true }).click();
const page1 = (data: unknown[]) => ({ body: { data, next_cursor: null, total: data.length } });
const photoFile = (page: Page) =>
  page
    .getByLabel("Adicionar mais fotos")
    .setInputFiles({ name: "foto.gif", mimeType: "image/gif", buffer: Buffer.from("x") });

const find = (name: string) => screens.find((item) => item.name === name)!;
/** Estado a partir de uma tela já montada, com rotas a mais. */
const from = (
  screen: string,
  name: string,
  rest: Omit<State, "name" | "path" | "api">,
  api = {},
) => {
  const { path, api: original } = find(screen);
  return { ...rest, name, path, api: { ...original, ...api } };
};

const draft = { ...mel, publication: "draft" };
const novo = { name: "T05", path: "/patas/animais/novo", api: auth };
const ongData = (screen: string) =>
  (find(screen).api[`GET ${base}`] as { body: { data: object } }).body.data;
const signedIn = (page: Page) =>
  page
    .getByLabel("E-mail")
    .fill("maria@ong.org")
    .then(() => page.getByLabel("Senha", { exact: true }).fill("senha-1234"));
const invite = (needs_password: boolean): Handlers => ({
  ...auth,
  "POST /auth/invitations/show": {
    body: {
      data: {
        ong_name: "Patas do Vale",
        color: "#18181b",
        logo_url: null,
        email: "convidada@ong.org",
        role: "care",
        needs_password,
      },
    },
  },
});
const request = `${base}/adoption-requests`;
const searchPhone = async (page: Page) => {
  await page.getByLabel("Telefone do titular").fill("(41) 90000-0000");
  await click(page, "Buscar");
};
const erase = async (page: Page) => {
  await searchPhone(page);
  await click(page, "Apagar dados");
  await confirm(page, "Apagar");
};

let decidedElsewhere = false;
const pending = { id: "i1", email: "convidada@ong.org", role: "care", expires_at: ago(-7) };
const forgot = async (page: Page) => {
  await page.getByLabel("E-mail").fill("ana@exemplo.org");
  await click(page, "Enviar link");
};
const newPassword = async (page: Page) => {
  await page.getByLabel("Nova senha", { exact: true }).fill("senha-1234");
  await page.getByLabel("Repita a nova senha").fill("senha-1234");
  await click(page, "Salvar nova senha");
};

const states: State[] = [
  {
    ...from("T01", "T01-credenciais", {
      see: "Entrar",
      act: async (page) => {
        await signedIn(page);
        await click(page, "Entrar");
        await expect(page.getByRole("alert").first()).toBeVisible();
      },
    }),
    api: { "POST /auth/login": fail(422, { detail: "E-mail ou senha incorretos." }) },
  },
  ...(
    [
      ["T01-muitas", fail(429), "Muitas tentativas"],
      ["T01-sem-conexao", fail(500), "Sem conexão"],
    ] as const
  ).map(([name, reply, see]) => ({
    ...from("T01", name, {
      see,
      act: async (page) => {
        await signedIn(page);
        await click(page, "Entrar");
      },
    }),
    api: { "POST /auth/login": reply },
  })),
  { ...from("T01", "T01-expirada", { see: "Sua sessão expirou" }), path: "/entrar?expirou=1" },
  from("T01", "T01-campo", {
    see: "Erro:",
    act: (page) => click(page, "Entrar"),
  }),
  {
    name: "T02-conta-existente",
    path: "/convite#token-ficticio",
    api: invite(false),
    see: "Já existe uma conta com este e-mail",
    act: async (page) => {
      await expect(page.getByRole("button", { name: "Entrar e aceitar" })).toBeVisible();
      await page.getByLabel("Senha", { exact: true }).fill("senha-1234");
      await page.locator(":focus").blur();
    },
  },
  {
    name: "T02-senhas",
    path: "/convite#token-ficticio",
    api: invite(true),
    see: "Erro: as senhas não coincidem",
    act: async (page) => {
      await page.getByLabel("Nome", { exact: true }).fill("Maria Souza");
      await page.getByLabel("Senha", { exact: true }).fill("curta");
      await click(page, "Criar conta e entrar");
    },
  },
  {
    name: "T02-invalido",
    path: "/convite#token-ficticio",
    api: { "POST /auth/invitations/show": fail(404) },
    see: "convite",
  },
  {
    name: "T02-rede",
    path: "/convite#token-ficticio",
    api: { ...invite(true), "POST /auth/invitations/accept": fail(500) },
    see: "Verifique a internet e tente de novo.",
    act: async (page) => {
      await page.getByLabel("Nome", { exact: true }).fill("Maria Souza");
      await page.getByLabel("Senha", { exact: true }).fill("senha-1234");
      await page.getByLabel("Confirmar senha").fill("senha-1234");
      await click(page, "Criar conta e entrar");
    },
  },
  {
    name: "T03-sem-ong",
    path: "/",
    api: { "GET /auth/me": { body: { data: { ...me, ongs: [] } } } },
    see: "Sem ONG vinculada",
  },
  {
    name: "T04-vazio",
    path: "/patas/animais",
    api: { ...auth, [`GET ${base}/animals`]: page1([]) },
    see: "Nenhum",
  },
  {
    name: "T04-carregando",
    path: "/patas/animais",
    api: auth,
    hang: `${base}/animals`,
    see: "Animais",
  },
  {
    name: "T04-erro",
    path: "/patas/animais",
    api: { ...auth, [`GET ${base}/animals`]: fail(500) },
    see: "Não foi possível carregar os animais",
  },
  {
    name: "T04-nao-encontrado",
    path: "/outra/animais",
    api: auth,
    see: "Não encontrado",
  },
  {
    name: "T04-negado",
    path: "/amigos/pessoas",
    api: auth,
    see: "Acesso negado",
  },
  { ...novo, name: "T05-novo", see: "Novo animal" },
  {
    ...novo,
    name: "T05-obrigatorios",
    see: "Corrija os campos destacados",
    act: async (page) => {
      await page.getByLabel("Sexo").selectOption("female");
      await page.getByLabel("Porte").selectOption("medium");
      await click(page, "Salvar");
    },
  },
  from(
    "T05",
    "T05-erro-salvar",
    { see: "Não foi possível salvar", act: (page) => click(page, "Salvar") },
    { [`PATCH ${base}/animals/a1`]: fail(500) },
  ),
  from(
    "T05",
    "T05-conflito",
    { see: "Este animal mudou", act: (page) => click(page, "Enviar para análise") },
    { [`POST ${base}/animals/a1/submit`]: fail(409, { type: "/problems/animal-changed" }) },
  ),
  from("T05", "T05-foto-recusada", { see: "Foto não enviada", act: photoFile }),
  from(
    "T05",
    "T05-publicado",
    { see: "Salvar tira o animal do catálogo" },
    {
      [`GET ${base}/animals/a1`]: { body: { data: mel } },
      "GET /auth/me": { body: { data: { ...me, ongs: [{ ...patas, role: "care" }] } } },
    },
  ),
  from(
    "T05",
    "T05-devolvido",
    { see: "Devolvido pela coordenação" },
    {
      [`GET ${base}/animals/a1`]: {
        body: { data: { ...draft, return_reason: "As fotos estão escuras. Envie novas." } },
      },
    },
  ),
  from("T05", "T05-remover-foto", {
    see: "Remover esta foto?",
    act: (page) => click(page, /Remover ?foto 2/),
  }),
  {
    name: "T06-vazio",
    path: "/patas/analise",
    api: { ...auth, [`GET ${base}/animals`]: page1([]) },
    see: "Nenhum animal",
  },
  {
    name: "T06-erro",
    path: "/patas/analise",
    api: { ...auth, [`GET ${base}/animals`]: fail(500) },
    see: "Não foi possível carregar a análise",
  },
  from(
    "T06b",
    "T06-publicado",
    {
      see: "Animal publicado",
      act: async (page) => {
        await page.getByRole("checkbox").check();
        await click(page, "Publicar");
      },
    },
    { [`POST ${base}/animals/a1/publish`]: { body: { data: mel } } },
  ),
  from("T06b", "T06-motivo", {
    see: "Erro: escreva o motivo",
    act: (page) => click(page, "Devolver"),
  }),
  {
    name: "T07-erro",
    path: "/patas/interessados",
    api: { ...auth, [`GET ${request}`]: fail(500) },
    see: "Não foi possível carregar os pedidos",
  },
  from(
    "T07b",
    "T07-erro-salvar",
    {
      see: "Não foi possível salvar",
      act: async (page) => {
        await page.getByLabel("Situação").selectOption("contacted");
        await click(page, /^Salvar/);
      },
    },
    { [`PATCH ${request}/p1`]: fail(500) },
  ),
  from("T07b", "T07-aprovar", {
    see: "Aprovar este pedido?",
    act: async (page) => {
      await page.getByLabel("Situação").selectOption("approved");
      await click(page, /^Salvar/);
    },
  }),
  from("T08", "T08-sem-telefone", {
    see: "Erro: informe o telefone",
    act: (page) => click(page, "Buscar"),
  }),
  from(
    "T08",
    "T08-nenhum",
    { see: "Nenhum pedido para este telefone", act: searchPhone },
    { [`POST ${request}/search`]: { body: { data: [] } } },
  ),
  from(
    "T08",
    "T08-erro-exportar",
    {
      see: "Não foi possível exportar",
      act: async (page) => {
        await searchPhone(page);
        await click(page, "Exportar");
      },
    },
    { [`POST ${request}/export`]: fail(500) },
  ),
  from("T08", "T08-apagar", {
    see: "Apagar os dados deste titular?",
    act: async (page) => {
      await searchPhone(page);
      await click(page, "Apagar dados");
    },
  }),
  from(
    "T08",
    "T08-erro-apagar",
    { see: "Não foi possível apagar", act: erase },
    { [`DELETE ${request}/p1`]: fail(500), [`DELETE ${request}/p9`]: fail(500) },
  ),
  from(
    "T08",
    "T08-apagado",
    { see: "Dados apagados", act: erase },
    { [`DELETE ${request}/p1`]: { status: 204 }, [`DELETE ${request}/p9`]: { status: 204 } },
  ),
  from(
    "T09",
    "T09-sem-convites",
    { see: "Nenhum convite pendente" },
    { [`GET ${base}/invitations`]: { body: { data: [] } } },
  ),
  { name: "T09-carregando", path: "/patas/pessoas", api: auth, hang: `${base}/`, see: "Pessoas" },
  from("T09", "T09-convidar", {
    see: "O convite vale por 7 dias.",
    act: (page) => click(page, "Convidar"),
  }),
  from("T09", "T09-email-invalido", {
    see: "Erro: informe um e-mail válido",
    act: async (page) => {
      await click(page, "Convidar");
      await page.getByRole("alertdialog").getByLabel("E-mail").fill("convidada");
      await confirm(page, "Enviar convite");
    },
  }),
  from(
    "T09",
    "T09-enviado",
    {
      see: "Convite enviado",
      act: async (page) => {
        await click(page, "Convidar");
        await page.getByRole("alertdialog").getByLabel("E-mail").fill("convidada@ong.org");
        await confirm(page, "Enviar convite");
      },
    },
    {
      [`POST ${base}/invitations`]: {
        status: 201,
        body: {
          data: { id: "i2", email: "convidada@ong.org", role: "care", expires_at: ago(-7) },
        },
      },
    },
  ),
  from(
    "T09",
    "T09-ultima-coordenacao",
    {
      see: "A ONG precisa de uma coordenação",
      act: async (page) => {
        await page.getByLabel("Perfil de Maria Souza").selectOption("care");
        await click(page, /Salvar ?perfil de Maria/);
      },
    },
    { [`PATCH ${base}/members/m1`]: fail(409) },
  ),
  from("T09", "T09-remover", {
    see: "perde o acesso",
    act: (page) => click(page, /Remover ?Pedro/),
  }),
  from(
    "T10",
    "T10-sem-logo",
    { see: "Nenhum logo cadastrado" },
    { [`GET ${base}`]: { body: { data: { ...ongData("T10"), logo_url: null } } } },
  ),
  from(
    "T10",
    "T10-salva",
    {
      see: "Marca salva",
      act: async (page) => {
        await page.getByLabel("Nome da ONG").fill("Patas do Vale ");
        await click(page, "Salvar");
      },
    },
    { [`PATCH ${base}`]: { body: { data: ongData("T10") } } },
  ),
  from("T10", "T10-campos", {
    see: "Erro:",
    act: async (page) => {
      await page.getByLabel("WhatsApp").fill("123");
      await page.getByLabel("E-mail de privacidade").fill("");
      await click(page, "Salvar");
    },
  }),
  from("T10", "T10-logo-recusado", {
    see: "Esse arquivo não serve como logo",
    act: (page) =>
      page
        .getByLabel("Logo", { exact: true })
        .setInputFiles({ name: "a.gif", mimeType: "image/gif", buffer: Buffer.from("x") }),
  }),
  from(
    "T11",
    "T11-sem-chave",
    { see: "Nenhuma chave cadastrada" },
    {
      [`GET ${base}`]: {
        body: { data: fullOng({ slug: "patas", pix_key: null, pix_key_type: null }) },
      },
      [`GET ${base}/pix/changes`]: { body: { data: [] } },
    },
  ),
  from("T11", "T11-tipo-recusado", {
    see: "Esse tipo de chave não é aceito",
    act: async (page) => {
      await page.getByLabel("Nova chave").fill("maria@ong.org");
      await click(page, "Trocar chave");
    },
  }),
  from("T11", "T11-cnpj", {
    see: "Erro: o CNPJ tem 14 números",
    act: async (page) => {
      await page.getByLabel("Nova chave").fill("123");
      await click(page, "Trocar chave");
    },
  }),
  from("T11", "T11-confirmar", {
    see: "Confirmar troca",
    act: async (page) => {
      await page.getByLabel("Nova chave").fill("11.111.111/1111-11");
      await click(page, "Trocar chave");
    },
  }),
  from(
    "T11",
    "T11-trocada",
    {
      see: "Chave trocada",
      act: async (page) => {
        await page.getByLabel("Nova chave").fill("11.111.111/1111-11");
        await click(page, "Trocar chave");
        await confirm(page, "Confirmar troca");
      },
    },
    { [`PUT ${base}/pix`]: { body: { data: ongData("T11") } } },
  ),
  from(
    "T11",
    "T11-falhou",
    {
      see: "A chave não foi trocada",
      act: async (page) => {
        await page.getByLabel("Nova chave").fill("11.111.111/1111-11");
        await click(page, "Trocar chave");
        await confirm(page, "Confirmar troca");
      },
    },
    { [`PUT ${base}/pix`]: fail(500) },
  ),
  from(
    "T12",
    "T12-vazio",
    { see: "Nenhuma campanha" },
    { [`GET ${base}/campaigns`]: { body: { data: [] } } },
  ),
  from("T12", "T12-formulario", { see: "Meta (R$)", act: (page) => click(page, "Nova campanha") }),
  from("T12", "T12-campos", {
    see: "Erro: use o formato 1.250,00",
    act: async (page) => {
      await click(page, "Nova campanha");
      await click(page, "Salvar campanha");
    },
  }),
  from(
    "T12",
    "T12-erro-salvar",
    {
      see: "Não deu para salvar",
      act: async (page) => {
        await click(page, "Nova campanha");
        await page.getByLabel("Título").fill("Castração");
        await page.getByLabel("Meta (R$)").fill("1.250,00");
        await click(page, "Salvar campanha");
      },
    },
    { [`POST ${base}/campaigns`]: fail(500) },
  ),
  from("T12", "T12-excluir", {
    see: "Excluir a campanha?",
    act: (page) => click(page, /^Excluir/),
  }),
  from(
    "T04",
    "T04-filtro",
    {
      see: "Nenhum animal encontrado",
      act: (page) =>
        page
          .getByLabel("Status")
          .selectOption("adopted")
          .then(() => {}),
    },
    {
      [`GET ${base}/animals`]: page1([]),
    },
  ),
  from(
    "T06b",
    "T06-mudou",
    {
      see: "O animal mudou",
      act: async (page) => {
        await page.getByRole("checkbox").check();
        await click(page, "Publicar");
      },
    },
    { [`POST ${base}/animals/a1/publish`]: fail(409, { type: "/problems/animal-changed" }) },
  ),
  {
    ...from("T06b", "T06-ja-decidido", {
      see: "Este animal já não está em análise",
      act: async (page) => {
        await page.getByRole("checkbox").check();
        await click(page, "Publicar");
      },
    }),
    api: {
      ...find("T06b").api,
      [`GET ${base}/animals/a1`]: () => {
        const publication = decidedElsewhere ? "published" : "review";
        decidedElsewhere = false;
        return { body: { data: { ...mel, publication } } };
      },
      [`POST ${base}/animals/a1/publish`]: () => {
        decidedElsewhere = true;
        return fail(409);
      },
    },
  },
  {
    name: "T07-vazio",
    path: "/patas/interessados",
    api: { ...auth, [`GET ${request}`]: page1([]) },
    see: "Nenhum pedido ainda",
  },
  {
    name: "T07-filtro",
    path: "/patas/interessados",
    api: { ...auth, [`GET ${request}`]: page1([]) },
    see: "Nenhum pedido nesta situação",
    act: (page) =>
      page
        .getByLabel("Situação")
        .selectOption("rejected")
        .then(() => {}),
  },
  from(
    "T07b",
    "T07-adotado",
    {
      see: "O pedido não foi aprovado.",
      act: async (page) => {
        await page.getByLabel("Situação").selectOption("approved");
        await click(page, /^Salvar/);
        await confirm(page, "Aprovar");
      },
    },
    { [`PATCH ${request}/p1`]: fail(409) },
  ),
  from(
    "T07b",
    "T07-anotacao",
    { see: "Erro: use no máximo 1000 caracteres", act: (page) => click(page, /^Salvar/) },
    {
      [`PATCH ${request}/p1`]: fail(422, {
        errors: { note: ["Erro: use no máximo 1000 caracteres"] },
      }),
    },
  ),
  from(
    "T07b",
    "T07-nao-encontrado",
    { see: "Não encontrado" },
    { [`GET ${request}/p1`]: fail(404) },
  ),
  ...(
    [
      ["T09-reenviado", { body: { data: pending } }, "Convite reenviado"],
      ["T09-muitos", fail(429), "Muitos convites em pouco tempo"],
      ["T09-nao-encontrado", fail(404), "Pessoa ou convite não encontrado"],
    ] as const
  ).map(([name, reply, see]) =>
    from(
      "T09",
      name,
      { see, act: (page) => click(page, /^Reenviar/) },
      { [`POST ${base}/invitations/i1/resend`]: reply },
    ),
  ),
  from("T10", "T10-apagar-whatsapp", {
    see: "Apagar o WhatsApp?",
    act: (page) => click(page, "Apagar WhatsApp"),
  }),
  from("T10", "T10-apagar-logo", {
    see: "Apagar o logo?",
    act: (page) => click(page, "Apagar logo"),
  }),
  from("T10", "T10-cor-formato", {
    see: "Erro: use o formato #RRGGBB",
    act: async (page) => {
      await page.getByLabel("Cor da ONG").fill("verde");
      await click(page, "Salvar");
    },
  }),
  from("T13", "T13-campo", { see: "Erro:", act: (page) => click(page, "Enviar link") }),
  from(
    "T13",
    "T13-enviado",
    { see: "Pedido recebido", act: forgot },
    { "POST /auth/password/forgot": { status: 204 } },
  ),
  from(
    "T13",
    "T13-erro",
    { see: "Não deu para enviar", act: forgot },
    { "POST /auth/password/forgot": fail(500) },
  ),
  from("T14", "T14-requisitos", {
    see: "Erro:",
    act: async (page) => {
      await page.getByLabel("Nova senha", { exact: true }).fill("abc12");
      await page.getByLabel("Repita a nova senha").fill("abc12");
      await click(page, "Salvar nova senha");
    },
  }),
  from(
    "T14",
    "T14-vencido",
    { see: "Link vencido ou já usado", act: newPassword },
    { "POST /auth/password/reset": fail(404) },
  ),
  from(
    "T14",
    "T14-erro",
    { see: "Não deu para salvar", act: newPassword },
    { "POST /auth/password/reset": fail(500) },
  ),
  from(
    "T14",
    "T14-trocada",
    { see: "Senha trocada", act: newPassword },
    { "POST /auth/password/reset": { status: 204 } },
  ),
  { name: "T03-carregando", path: "/", api: auth, hang: "/auth/me", see: "Escolha a ONG" },
  {
    name: "T03-erro",
    path: "/",
    api: { "GET /auth/me": fail(500) },
    see: "Não foi possível carregar suas ONGs",
  },
  from("T11", "T11-aleatoria", {
    see: "Erro: chave aleatória inválida",
    act: async (page) => {
      await page.getByLabel("Tipo").selectOption({ label: "Chave aleatória" });
      await page.getByLabel("Nova chave").fill("1234-abcd");
      await click(page, "Trocar chave");
    },
  }),
  from("T06a", "T06-carregando", { hang: `${base}/animals`, see: "Análise" }),
  from("T07a", "T07-carregando", { hang: request, see: "Interessados" }),
  from("T10", "T10-carregando", { hang: base, see: "Marca" }),
  from("T11", "T11-carregando", { hang: base, see: "Pix" }),
  from("T12", "T12-carregando", { hang: `${base}/campaigns`, see: "Campanhas" }),
];

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`estados ${colorScheme}`, () => {
    test.use({ viewport: { width: 1440, height: 900 }, colorScheme });

    for (const state of states) {
      test(`${state.name} ${colorScheme}`, async ({ page }) => {
        await page.clock.setFixedTime(NOW);
        await mockApi(page, state.api);
        if (state.hang) {
          await page.route(`http://localhost:8000/api/v1${state.hang}**`, () => {});
        }
        await page.goto(state.path);
        if (state.act) {
          await page.waitForLoadState("networkidle");
          await state.act(page);
        }
        await expect(page.getByText(state.see).first()).toBeVisible();
        if (state.hang) await expect(page.locator(".delayed").first()).toBeVisible();
        await page.waitForTimeout(400);
        const dialog = await page.getByRole("alertdialog").count();
        await capture(page, `estado-${state.name}-${colorScheme}`, !dialog);
      });
    }
  });
}
