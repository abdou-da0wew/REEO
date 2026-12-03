import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-reeo-ready', 'true');
});

test('imported board names stay inert in the saved-board delete dialog', async ({ page }) => {
  const payload = '<img src="/__reeo_xss_probe__" onerror="window.__reeoXssProbe = true">';
  await page.evaluate(async (name) => {
    const board = {
      name,
      offset: { x: 0, y: 0 },
      zoom: 100,
      variables: {},
      variableReferences: {},
      data: '[[],[]]',
    };
    await window.reeo.importFile(
      new File([JSON.stringify(board)], 'audit-xss.board', {
        type: 'application/json',
      }),
    );
    mainMenu.show();
    document.querySelector('.main-menu .open-board').show();
  }, payload);

  const row = page.locator('.main-menu .open-board li').filter({ hasText: payload });
  await expect(row).toBeVisible();
  await row.locator('i.material-icons').first().click();
  await expect(page.locator('#dialog .container')).toContainText(payload);
  await expect(page.locator('#dialog .container img')).toHaveCount(0);
  expect(await page.evaluate(() => Boolean(window.__reeoXssProbe))).toBe(false);
});

test('component names, console output, notifications, and collaboration names render as text', async ({
  page,
}) => {
  const payload = '<img src="/__reeo_xss_probe__" onerror="window.__reeoXssProbe = true">';
  await page.evaluate((name) => {
    const component = new Input(name, { x: 0, y: 0 });
    componentInfo.show(component, { x: 150, y: 150 });
    hoverBalloon.show(component);
    reeoConsole.log(name);
    reeoConsole.error(name);
    notifications.push(name, 'error');
    socket = { users: { [name]: { online: true } }, spectators: 0 };
    userList.show();
  }, payload);

  for (const selector of [
    '#componentInfo',
    '#hoverBalloon',
    '.console',
    '#notifications',
    '#userList',
  ]) {
    await expect(page.locator(`${selector} img`)).toHaveCount(0);
  }
  expect(await page.evaluate(() => Boolean(window.__reeoXssProbe))).toBe(false);
  await expect(page.locator('#componentInfo')).toContainText(payload);
  await expect(page.locator('#userList')).toContainText(payload);
});

test('collaboration sockets reject non-WebSocket and insecure production URLs', async ({
  page,
}) => {
  const result = await page.evaluate(() => {
    let callbackValue: boolean | undefined;
    const created = connectToSocket('javascript:window.__reeoSocketXss = true', (connected) => {
      callbackValue = connected;
    });
    return { created, callbackValue, executed: Boolean(window.__reeoSocketXss) };
  });
  expect(result).toEqual({ created: false, callbackValue: false, executed: false });
});

test('malformed collaboration frames close the socket instead of reaching the legacy parser', async ({
  page,
}) => {
  const result = await page.evaluate(() => {
    const OriginalWebSocket = window.WebSocket;
    const socket = {
      onopen: null as ((event: Event) => void) | null,
      onclose: null as ((event: CloseEvent) => void) | null,
      onerror: null as ((event: Event) => void) | null,
      onmessage: null as ((event: MessageEvent) => void) | null,
      closed: null as { code: number; reason: string } | null,
      close(code = 1000, reason = '') {
        this.closed = { code, reason };
      },
    };
    function mockWebSocket() {
      return socket;
    }

    window.WebSocket = mockWebSocket as unknown as typeof WebSocket;
    try {
      connectToSocket('ws://127.0.0.1:9000', () => undefined);
      socket.onmessage?.(
        new MessageEvent('message', {
          data: JSON.stringify({ type: 'board', data: '{invalid json' }),
        }),
      );
      return socket.closed;
    } finally {
      window.WebSocket = OriginalWebSocket;
    }
  });

  expect(result).toEqual({ code: 1003, reason: 'Invalid collaboration message' });
});

test('cyclic wire fan-in graphs terminate without recursive stack growth', async ({ page }) => {
  const result = await page.evaluate(() => {
    const a = new Wire([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ]);
    const b = new Wire([
      { x: 1, y: 0 },
      { x: 2, y: 0 },
    ]);
    const c = new Wire([
      { x: 2, y: 0 },
      { x: 0, y: 0 },
    ]);
    a.input = [b, c];
    b.input = [a, c];
    c.input = [a, b];
    a.value = b.value = c.value = 1;
    return a.updateValue(0);
  });

  expect(Number.isFinite(result)).toBe(true);
});

test('reopening the waypoint menu cancels a pending delayed hide', async ({ page }) => {
  await page.evaluate(() => {
    waypoints = [
      { x: 0, y: 0, label: 'A' },
      { x: 1, y: 1, label: 'B' },
    ];
    waypointsMenu.show(120, 120);
    waypointsMenu.hide();
    waypointsMenu.show(120, 120);
  });

  await expect(page.locator('#waypointsMenu')).toBeVisible();
  await page.waitForTimeout(250);
  await expect(page.locator('#waypointsMenu')).toBeVisible();
});
