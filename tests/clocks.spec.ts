import { test, expect, Page } from '@playwright/test';

const CLOCKS = [
  { id: 'dilation', n: 1, title: 'Time dilation', series: 1 },
  { id: 'timecode', n: 2, title: 'Time code', series: 1 },
  { id: 'html', n: 3, title: 'HTML. Time.', series: 1 },
  { id: 'stop', n: 4, title: 'Time stop', series: 1 },
  { id: 'words', n: 5, title: 'Time time', series: 1 },
  { id: 'livedie', n: 6, title: 'Live by the clock', series: 2 },
  { id: 'here', n: 7, title: 'Time is here', series: 2 },
  { id: 'isit', n: 8, title: 'Is it time', series: 2 },
  { id: 'left', n: 9, title: 'Time is all we have', series: 2 },
  { id: 'wait', n: 10, title: 'Time to wait', series: 2 },
  { id: 'money', n: 11, title: 'Time is money', series: 3 },
  { id: 'doyou', n: 12, title: 'Do you have the time', series: 3 },
  { id: 'machine', n: 13, title: 'Time Machine', series: 3 },
  { id: 'inbox', n: 14, title: 'Time in a box', series: 3 },
  { id: 'ontime', n: 15, title: 'On time', series: 3 },
  { id: 'orama', n: 16, title: 'Time o rama', series: 4 },
  { id: 'half', n: 17, title: 'Time in a half', series: 4 },
  { id: 'baked', n: 18, title: 'Time half baked', series: 4 },
  { id: 'surprise', n: 19, title: 'Time surprise', series: 4 },
  { id: 'spent', n: 20, title: 'Time well spent', series: 4 },
  { id: 'toupee', n: 21, title: 'Time toupee', series: 5 },
  { id: 'precious', n: 22, title: 'Time is precious', series: 5 },
  { id: 'hands', n: 23, title: 'Time on our hands', series: 5 },
  { id: 'crisis', n: 24, title: 'Time crisis', series: 5 },
  { id: 'go', n: 25, title: 'Time to go', series: 5 },
  { id: 'everything', n: 26, title: 'Time is everything', series: 6 },
  { id: 'timex', n: 27, title: 'Timex', series: 6 },
  { id: 'soldier', n: 28, title: 'Time soldier', series: 6 },
  { id: 'destiny', n: 29, title: 'Time to fulfill your destiny', series: 6 },
  { id: 'tiles', n: 30, title: 'Tile expansion', series: 6 },
  { id: 'is', n: 31, title: 'Time is.', series: 7 },
  { id: 'yours', n: 32, title: 'Time is yours', series: 7 },
  { id: 'giveback', n: 33, title: 'Give back time', series: 7 },
  { id: 'its', n: 34, title: "It's time", series: 7 },
  { id: 'timed', n: 35, title: 'Timed', series: 7 },
  { id: 'inyourhands', n: 36, title: 'Time in your hands', series: 8 },
  { id: 'tostop', n: 37, title: 'Time to stop', series: 8 },
  { id: 'timer', n: 38, title: 'Timer', series: 8 },
  { id: 'timeclock', n: 39, title: 'Time clock', series: 8 },
  { id: 'adjust', n: 40, title: 'Time adjustments', series: 8 },
];

const SERIES_4 = CLOCKS.filter(c => c.series === 4);
const SERIES_5 = CLOCKS.filter(c => c.series === 5);
const SERIES_6 = CLOCKS.filter(c => c.series === 6);
const SERIES_7 = CLOCKS.filter(c => c.series === 7);
const SERIES_8 = CLOCKS.filter(c => c.series === 8);

test.describe('Index page', () => {
  test('loads and shows 40 clocks', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.tile:not(.wall)')).toHaveCount(40);
  });

  test('shows Series 01-08 headers', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.ser')).toHaveCount(8);
    await expect(page.locator('.ser b')).toContainText(['Series 01', 'Series 02', 'Series 03', 'Series 04', 'Series 05', 'Series 06', 'Series 07', 'Series 08']);
  });

  test('shows wall mode tiles for each series and all forty', async ({ page }) => {
    await page.goto('/');
    const wallTiles = page.locator('.tile.wall');
    await expect(wallTiles).toHaveCount(9);
    await expect(page.locator('.tile.wall:has-text("all forty")')).toHaveCount(1);
  });
});

test.describe('All clocks load', () => {
  for (const clock of CLOCKS) {
    test(`Clock ${clock.n}: ${clock.title} (#/${clock.id}) loads`, async ({ page }) => {
      await page.goto(`/#/${clock.id}`);
      await expect(page.locator('#clock')).toBeVisible();
      await expect(page.locator('#c-title')).toContainText(clock.title);
      await expect(page.locator('.clk')).toBeVisible();
    });
  }
});

test.describe('Series 04 clocks', () => {
  test('Clock 16: Time o rama displays widescreen format', async ({ page }) => {
    await page.goto('/#/orama');
    await expect(page.locator('.o-screen')).toBeVisible();
    await expect(page.locator('.o-time')).toBeVisible();
    await expect(page.locator('.o-pres')).toContainText('TIME PRESENTS');
    const timeText = await page.locator('.o-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 17: Time in a half shows fractions', async ({ page }) => {
    await page.goto('/#/half');
    await expect(page.locator('.hf-main')).toBeVisible();
    await expect(page.locator('.hf-row')).toHaveCount(3);
    await expect(page.locator('.hf-time')).toBeVisible();
    const timeText = await page.locator('.hf-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 18: Time half baked shows oven metaphor', async ({ page }) => {
    await page.goto('/#/baked');
    await expect(page.locator('.bk-oven')).toBeVisible();
    await expect(page.locator('.bk-state')).toBeVisible();
    const state = await page.locator('.bk-state').textContent();
    expect(['RAW', 'WARMING', 'RISING', 'BROWNING', 'CRISPING', 'GOLDEN', 'DONE', 'PERFECT']).toContain(state);
  });

  test('Clock 19: Time surprise shows calm or reveal', async ({ page }) => {
    await page.goto('/#/surprise');
    await expect(page.locator('.su-stage')).toBeVisible();
    const calm = page.locator('.su-calm');
    const reveal = page.locator('.su-reveal');
    const calmVisible = await calm.isVisible();
    const revealVisible = await reveal.isVisible();
    expect(calmVisible || revealVisible).toBeTruthy();
  });

  test('Clock 20: Time well spent shows receipt format', async ({ page }) => {
    await page.goto('/#/spent');
    await expect(page.locator('.sp-receipt')).toBeVisible();
    await expect(page.locator('.sp-store')).toContainText('TIME WELL SPENT');
    await expect(page.locator('.sp-time')).toBeVisible();
    const timeText = await page.locator('.sp-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });
});

test.describe('Series 05 clocks', () => {
  test('Clock 21: Time toupee displays bald head with time hair', async ({ page }) => {
    await page.goto('/#/toupee');
    await expect(page.locator('.tp-stage')).toBeVisible();
    await expect(page.locator('.tp-hair')).toBeVisible();
    await expect(page.locator('.tp-face')).toBeVisible();
    const timeText = await page.locator('.tp-hair').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 22: Time is precious displays jewel/auction format', async ({ page }) => {
    await page.goto('/#/precious');
    await expect(page.locator('.pr-case')).toBeVisible();
    await expect(page.locator('.pr-jewel')).toBeVisible();
    await expect(page.locator('.pr-ct')).toBeVisible();
    const caratText = await page.locator('.pr-ct').textContent();
    expect(caratText).toMatch(/\d+ ct/);
  });

  test('Clock 23: Time on our hands displays finger gestures', async ({ page }) => {
    await page.goto('/#/hands');
    await expect(page.locator('.hn-main')).toBeVisible();
    await expect(page.locator('.hn-hr')).toBeVisible();
    await expect(page.locator('.hn-mn')).toBeVisible();
    const timeText = await page.locator('.hn-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 24: Time crisis displays escalating status', async ({ page }) => {
    await page.goto('/#/crisis');
    await expect(page.locator('.cr-console')).toBeVisible();
    await expect(page.locator('.cr-level')).toBeVisible();
    await expect(page.locator('.cr-time')).toBeVisible();
    const level = await page.locator('.cr-level').textContent();
    expect(['ALL CLEAR', 'ADVISORY', 'WATCH', 'WARNING', 'ALERT', 'CRITICAL', 'CRISIS']).toContain(level);
  });

  test('Clock 25: Time to go displays departures board', async ({ page }) => {
    await page.goto('/#/go');
    await expect(page.locator('.tg-board')).toBeVisible();
    await expect(page.locator('.tg-head')).toContainText('DEPARTURES');
    await expect(page.locator('.tg-cd-val')).toBeVisible();
    const countdown = await page.locator('.tg-cd-val').textContent();
    expect(countdown).toMatch(/\d{2}:\d{2}/);
  });
});

test.describe('Series 06 clocks', () => {
  test('Clock 26: Time is everything displays categorized inventory', async ({ page }) => {
    await page.goto('/#/everything');
    await expect(page.locator('.evr')).toBeVisible();
    await expect(page.locator('.ev-cv')).toBeVisible();
    await expect(page.locator('.ev-time')).toBeVisible();
    await expect(page.locator('.ev-slots i')).toHaveCount(24);
    const timeText = await page.locator('.ev-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 27: Timex displays torture test log', async ({ page }) => {
    await page.goto('/#/timex');
    await expect(page.locator('.tmx')).toBeVisible();
    await expect(page.locator('.tx-brand')).toContainText('TIMEX');
    await expect(page.locator('.tx-time')).toBeVisible();
    await expect(page.locator('.tx-status')).toContainText('OPERATIONAL');
    const timeText = await page.locator('.tx-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 28: Time soldier displays military orders', async ({ page }) => {
    await page.goto('/#/soldier');
    await expect(page.locator('.sld')).toBeVisible();
    await expect(page.locator('.sl-rv')).toBeVisible();
    await expect(page.locator('.sl-march')).toBeVisible();
    await expect(page.locator('.sl-cad')).toBeVisible();
    await expect(page.locator('.sl-cmd')).toBeVisible();
    const timeText = await page.locator('.sl-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 29: Time to fulfill your destiny displays quest', async ({ page }) => {
    await page.goto('/#/destiny');
    await expect(page.locator('.dst')).toBeVisible();
    await expect(page.locator('.ds-cn')).toBeVisible();
    await expect(page.locator('.ds-ct')).toBeVisible();
    await expect(page.locator('.ds-pv')).toBeVisible();
    const chapter = await page.locator('.ds-cn').textContent();
    expect(chapter).toMatch(/CHAPTER \d+/);
  });

  test('Clock 30: Tile expansion Model 3 (default) displays correctly', async ({ page }) => {
    await page.goto('/#/tiles');
    await expect(page.locator('.til')).toBeVisible();
    await expect(page.locator('.til')).toHaveAttribute('data-model', '3');
    await expect(page.locator('.ti-m3')).toBeVisible();
    await expect(page.locator('.ti-m3-row')).toHaveCount(5);
  });

  test('Clock 30: M3 has 5 rows (HH:MM, SS:MS, Day, DD:MM, YYYY)', async ({ page }) => {
    await page.goto('/#/tiles?m=3');
    await expect(page.locator('.ti-row-hhmm')).toBeVisible();
    await expect(page.locator('.ti-row-ssms')).toBeVisible();
    await expect(page.locator('.ti-row-day')).toBeVisible();
    await expect(page.locator('.ti-row-ddmm')).toBeVisible();
    await expect(page.locator('.ti-row-yyyy')).toBeVisible();
  });

  test('Clock 30: Tile expansion Model 2 loads via ?m=2', async ({ page }) => {
    await page.goto('/#/tiles?m=2');
    await expect(page.locator('.til')).toHaveAttribute('data-model', '2');
    await expect(page.locator('.ti-hm')).toBeVisible();
    await expect(page.locator('.ti-ssms')).toBeVisible();
  });

  test('Clock 30: Tile expansion Model 1 loads via ?m=1', async ({ page }) => {
    await page.goto('/#/tiles?m=1');
    await expect(page.locator('.til')).toHaveAttribute('data-model', '1');
    await expect(page.locator('.ti-grid')).toBeVisible();
    await expect(page.locator('.ti-m1 .ti-time')).toBeVisible();
  });

  test('Clock 30: Model switcher works (M1 -> M2 -> M3)', async ({ page }) => {
    await page.goto('/#/tiles?m=1');
    await expect(page.locator('.til')).toHaveAttribute('data-model', '1');
    await page.locator('.ti-btn[data-m="2"]').click();
    await expect(page.locator('.til')).toHaveAttribute('data-model', '2');
    await page.locator('.ti-btn[data-m="3"]').click();
    await expect(page.locator('.til')).toHaveAttribute('data-model', '3');
    await page.locator('.ti-btn[data-m="1"]').click();
    await expect(page.locator('.til')).toHaveAttribute('data-model', '1');
  });

  test('Clock 30: Keyboard shortcuts for model switching (1, 2, 3)', async ({ page }) => {
    await page.goto('/#/tiles');
    await expect(page.locator('.til')).toHaveAttribute('data-model', '3');
    await page.keyboard.press('1');
    await expect(page.locator('.til')).toHaveAttribute('data-model', '1');
    await page.keyboard.press('2');
    await expect(page.locator('.til')).toHaveAttribute('data-model', '2');
    await page.keyboard.press('3');
    await expect(page.locator('.til')).toHaveAttribute('data-model', '3');
    await page.keyboard.press('[');
    await expect(page.locator('.til')).toHaveAttribute('data-model', '1');
    await page.keyboard.press(']');
    await expect(page.locator('.til')).toHaveAttribute('data-model', '3');
  });

  test('Clock 30: M3 displays 2-digit month', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-22T14:30:45.123');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/tiles?m=3');
    await page.waitForTimeout(200);
    const moDigits = await page.locator('.ti-mo .ti-m3-digit').count();
    expect(moDigits).toBe(2);
  });

  test('Clock 30: M3 displays WEDNESDAY on Wednesday without overflow', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-23T14:30:45.500');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/tiles?m=3');
    await page.waitForTimeout(200);
    const letters = await page.locator('.ti-day-band .ti-m3-letter').count();
    expect(letters).toBe(9);
    
    const dayBand = page.locator('.ti-day-band');
    const dayBox = await dayBand.boundingBox();
    const viewport = page.viewportSize();
    expect(dayBox).not.toBeNull();
    if (dayBox && viewport) {
      expect(dayBox.x).toBeGreaterThanOrEqual(0);
      expect(dayBox.x + dayBox.width).toBeLessThanOrEqual(viewport.width);
    }
  });

  test('Clock 30: M3 uniform digit tiles have same dimensions', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-22T14:30:45.500');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/tiles?m=3');
    await page.waitForTimeout(200);
    
    const hhDigit = await page.locator('.ti-hh .ti-m3-digit').first().boundingBox();
    const moDigit = await page.locator('.ti-mo .ti-m3-digit').first().boundingBox();
    const yyDigit = await page.locator('.ti-yy .ti-m3-digit').first().boundingBox();
    
    expect(hhDigit).not.toBeNull();
    expect(moDigit).not.toBeNull();
    expect(yyDigit).not.toBeNull();
    
    if (hhDigit && moDigit && yyDigit) {
      const tolerance = 2;
      expect(Math.abs(hhDigit.width - moDigit.width)).toBeLessThanOrEqual(tolerance);
      expect(Math.abs(hhDigit.width - yyDigit.width)).toBeLessThanOrEqual(tolerance);
    }
  });

  test('Clock 30: M3 each digit is 3x5 grid (15 tiles)', async ({ page }) => {
    await page.goto('/#/tiles?m=3');
    await page.waitForTimeout(200);
    
    const hhFirstDigit = page.locator('.ti-hh .ti-m3-digit').first();
    const tileCount = await hhFirstDigit.locator('i').count();
    expect(tileCount).toBe(15);
  });

  test('Clock 30: Tiles have square corners', async ({ page }) => {
    await page.goto('/#/tiles?m=2');
    await page.waitForSelector('.ti-char i.on');
    const borderRadius = await page.evaluate(() => {
      const tile = document.querySelector('.ti-char i.on');
      return tile ? getComputedStyle(tile).borderRadius : null;
    });
    expect(borderRadius).toBe('0px');
  });
});

test.describe('Fixed time checks', () => {
  test('midnight (00:00:00) renders correctly', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T00:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/orama');
    await expect(page.locator('.o-h')).toHaveText('00');
    await expect(page.locator('.o-m')).toHaveText('00');
    await expect(page.locator('.o-s')).toHaveText('00');
  });

  test('on the hour (14:00:00) renders correctly', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T14:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/spent');
    await expect(page.locator('.sp-spent')).toHaveText('14');
    await expect(page.locator('.sp-left')).toHaveText('9');
  });

  test('baked shows correct doneness at different times', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T23:30:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/baked');
    const state = await page.locator('.bk-state').textContent();
    expect(['DONE', 'PERFECT']).toContain(state);
  });

  test('half shows correct fractions at 12:30:30', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T12:30:30');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/half');
    await expect(page.locator('.hf-time')).toHaveText('12:30:30');
    await expect(page.locator('.hf-hv')).toHaveText('12');
    await expect(page.locator('.hf-mv')).toHaveText('30');
    await expect(page.locator('.hf-sv')).toHaveText('30');
  });

  test('surprise shows deterministic reveal type', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T10:03:02');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/surprise');
    await expect(page.locator('.su-reveal')).toBeVisible();
    await expect(page.locator('.su-time')).toHaveText('10:03');
    const type = await page.locator('.su-type').textContent();
    expect(['FLIP', 'ZOOM', 'SLIDE', 'FADE', 'BOUNCE', 'SPIN']).toContain(type);
  });
});

test.describe('Kiosk mode', () => {
  test('kiosk=1 hides chrome', async ({ page }) => {
    await page.goto('/?kiosk=1#/orama');
    await expect(page.locator('body')).toHaveClass(/kiosk/);
    await expect(page.locator('.chrome')).toBeHidden();
  });

  test('series=4 filter works', async ({ page }) => {
    await page.goto('/?series=4');
    await expect(page.locator('.tile:not(.wall)')).toHaveCount(5);
  });
});

test.describe('Navigation', () => {
  test('swipe navigation works between clocks', async ({ page }) => {
    await page.goto('/#/orama');
    await expect(page.locator('#c-title')).toContainText('Time o rama');
    
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#c-title')).toContainText('Time in a half');
    
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#c-title')).toContainText('Time o rama');
  });

  test('back button returns to index', async ({ page }) => {
    await page.goto('/#/spent');
    await page.locator('#back').click();
    await expect(page.locator('#index')).toBeVisible();
  });
});

test.describe('Visual rendering', () => {
  for (const clock of [...SERIES_4, ...SERIES_5, ...SERIES_6, ...SERIES_7, ...SERIES_8]) {
    test(`Clock ${clock.n}: ${clock.title} has no console errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', msg => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      
      await page.goto(`/#/${clock.id}`);
      await page.waitForTimeout(500);
      
      expect(errors).toHaveLength(0);
    });
  }
});

test.describe('True black background', () => {
  for (const clock of [...SERIES_4, ...SERIES_5, ...SERIES_6, ...SERIES_7, ...SERIES_8]) {
    test(`Clock ${clock.n}: ${clock.title} has black background`, async ({ page }) => {
      await page.goto(`/#/${clock.id}`);
      const bgColor = await page.evaluate(() => {
        return getComputedStyle(document.body).backgroundColor;
      });
      expect(bgColor).toBe('rgb(0, 0, 0)');
    });
  }
});

test.describe('Series 05 fixed time checks', () => {
  test('crisis resets at :00', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T14:00:03');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/crisis');
    await expect(page.locator('.cr-level')).toHaveText('ALL CLEAR');
  });

  test('crisis escalates through the minute', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T14:00:55');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/crisis');
    const level = await page.locator('.cr-level').textContent();
    expect(['ALERT', 'CRITICAL']).toContain(level);
  });

  test('togo shows correct next hour', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T14:30:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/go');
    await expect(page.locator('.tg-dep')).toHaveText('15:00');
    await expect(page.locator('.tg-now')).toHaveText('14:30');
  });

  test('hands shows correct finger count for hour 5', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T05:30:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/hands');
    await expect(page.locator('.hn-hd')).toHaveText('05');
    await expect(page.locator('.hn-md')).toHaveText('30');
  });

  test('precious shows correct carat for midnight', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T00:30:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/precious');
    await expect(page.locator('.pr-ct')).toHaveText('24 ct');
  });
});

test.describe('Kiosk mode Series 05', () => {
  test('series=5 filter works', async ({ page }) => {
    await page.goto('/?series=5');
    await expect(page.locator('.tile:not(.wall)')).toHaveCount(5);
  });
});

test.describe('Kiosk mode Series 06', () => {
  test('series=6 filter works', async ({ page }) => {
    await page.goto('/?series=6');
    await expect(page.locator('.tile:not(.wall)')).toHaveCount(5);
  });

  test('kiosk=1&series=6 starts with everything clock', async ({ page }) => {
    await page.goto('/?kiosk=1&series=6#/everything');
    await expect(page.locator('body')).toHaveClass(/kiosk/);
    await expect(page.locator('.evr')).toBeVisible();
  });
});

test.describe('Series 06 fixed time checks', () => {
  test('everything shows correct category at midnight', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T00:30:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/everything');
    await expect(page.locator('.ev-cv')).toHaveText('DAWN');
  });

  test('soldier shows correct rank at noon', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T12:30:45');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/soldier');
    await expect(page.locator('.sl-rv')).toHaveText('1200');
    await expect(page.locator('.sl-march')).toHaveText('30');
    await expect(page.locator('.sl-cad')).toHaveText('45');
  });

  test('destiny shows correct chapter at midnight', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T00:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/destiny');
    await expect(page.locator('.ds-cn')).toHaveText('CHAPTER 1');
    await expect(page.locator('.ds-ct')).toHaveText('THE DARKEST HOUR');
  });

  test('destiny shows noon chapter', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T12:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/destiny');
    await expect(page.locator('.ds-cn')).toHaveText('CHAPTER 13');
    await expect(page.locator('.ds-ct')).toHaveText('THE THRESHOLD');
  });

  test('timex shows correct runtime at noon', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T12:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/timex');
    await expect(page.locator('.tx-run')).toHaveText('12:00:00');
    await expect(page.locator('.tx-ticks')).toContainText('43,200');
  });
});

test.describe('Series 07 clocks', () => {
  test('Clock 31: Time is. displays declarative sentence', async ({ page }) => {
    await page.goto('/#/is');
    await expect(page.locator('.tis')).toBeVisible();
    await expect(page.locator('.ti-subj')).toHaveText('Time');
    await expect(page.locator('.ti-verb')).toHaveText('is');
    await expect(page.locator('.ti-pred')).toBeVisible();
    const timeText = await page.locator('.ti-pred').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 32: Time is yours displays gift format', async ({ page }) => {
    await page.goto('/#/yours');
    await expect(page.locator('.yrs')).toBeVisible();
    await expect(page.locator('.yr-gift')).toBeVisible();
    await expect(page.locator('.yr-time')).toBeVisible();
    await expect(page.locator('.yr-used')).toBeVisible();
    await expect(page.locator('.yr-left')).toBeVisible();
    const timeText = await page.locator('.yr-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 33: Give back time displays refund counter', async ({ page }) => {
    await page.goto('/#/giveback');
    await expect(page.locator('.gvb')).toBeVisible();
    await expect(page.locator('.gb-box')).toBeVisible();
    await expect(page.locator('.gb-time')).toBeVisible();
    await expect(page.locator('.gb-cv')).toBeVisible();
    const timeText = await page.locator('.gb-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 34: It\'s time displays announcement', async ({ page }) => {
    await page.goto('/#/its');
    await expect(page.locator('.its')).toBeVisible();
    await expect(page.locator('.it-announce')).toHaveText("It's time.");
    await expect(page.locator('.it-time')).toBeVisible();
    await expect(page.locator('.it-cv')).toBeVisible();
    const timeText = await page.locator('.it-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 35: Timed displays exam timer format', async ({ page }) => {
    await page.goto('/#/timed');
    await expect(page.locator('.tmd')).toBeVisible();
    await expect(page.locator('.tm-elapsed')).toBeVisible();
    await expect(page.locator('.tm-ev')).toBeVisible();
    await expect(page.locator('.tm-rem')).toBeVisible();
    const elapsedText = await page.locator('.tm-ev').textContent();
    expect(elapsedText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });
});

test.describe('Kiosk mode Series 07', () => {
  test('series=7 filter works', async ({ page }) => {
    await page.goto('/?series=7');
    await expect(page.locator('.tile:not(.wall)')).toHaveCount(5);
  });

  test('kiosk=1&series=7 starts with timeis clock', async ({ page }) => {
    await page.goto('/?kiosk=1&series=7#/is');
    await expect(page.locator('body')).toHaveClass(/kiosk/);
    await expect(page.locator('.tis')).toBeVisible();
  });
});

test.describe('Series 07 fixed time checks', () => {
  test('timeis shows correct time at noon', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T12:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/is');
    await expect(page.locator('.ti-pred')).toHaveText('12:00:00');
  });

  test('yours shows correct used/remaining at noon', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T12:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/yours');
    await expect(page.locator('.yr-used')).toHaveText('12h 00m');
    await expect(page.locator('.yr-left')).toHaveText('12h 00m');
  });

  test('giveback shows correct seconds returned at noon', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T12:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/giveback');
    await expect(page.locator('.gb-cv')).toHaveText('43,200');
  });

  test('itstime shows correct context at different hours', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T07:30:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/its');
    await expect(page.locator('.it-cv')).toHaveText('TIME FOR BREAKFAST');
  });

  test('timed shows correct elapsed at noon', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T12:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/timed');
    await expect(page.locator('.tm-ev')).toHaveText('12:00:00');
    await expect(page.locator('.tm-secs')).toContainText('43,200');
  });

  test('timeis shows midnight correctly', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T00:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/is');
    await expect(page.locator('.ti-pred')).toHaveText('00:00:00');
  });

  test('timed shows zero elapsed at midnight', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T00:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });
    
    await page.goto('/#/timed');
    await expect(page.locator('.tm-ev')).toHaveText('00:00:00');
  });
});

test.describe('Series 08 clocks', () => {
  test('Clock 36: Time in your hands displays palm with time', async ({ page }) => {
    await page.goto('/#/inyourhands');
    await expect(page.locator('.iyh')).toBeVisible();
    await expect(page.locator('.iy-palm')).toBeVisible();
    await expect(page.locator('.iy-time')).toBeVisible();
    await expect(page.locator('.iyh')).toHaveAttribute('data-model', '1');
    const timeText = await page.locator('.iy-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 37: Time to stop displays stop signal with live time', async ({ page }) => {
    await page.goto('/#/tostop');
    await expect(page.locator('.tsp')).toBeVisible();
    await expect(page.locator('.ts-word')).toHaveText('STOP');
    await expect(page.locator('.ts-time')).toBeVisible();
    await expect(page.locator('.ts-live')).toContainText('LIVE');
    const timeText = await page.locator('.ts-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 38: Timer displays kitchen/lab timer', async ({ page }) => {
    await page.goto('/#/timer');
    await expect(page.locator('.tmr')).toBeVisible();
    await expect(page.locator('.tr-dial')).toBeVisible();
    await expect(page.locator('.tr-time')).toBeVisible();
    await expect(page.locator('.tr-left')).toBeVisible();
    const timeText = await page.locator('.tr-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 39: Time clock displays punch clock and card', async ({ page }) => {
    await page.goto('/#/timeclock');
    await expect(page.locator('.pkc')).toBeVisible();
    await expect(page.locator('.pk-stamp')).toBeVisible();
    await expect(page.locator('.pk-card')).toBeVisible();
    await expect(page.locator('.pk-now')).toBeVisible();
    const timeText = await page.locator('.pk-stamp').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Clock 40: Time adjustments displays calibration panel', async ({ page }) => {
    await page.goto('/#/adjust');
    await expect(page.locator('.adj')).toBeVisible();
    await expect(page.locator('.ad-panel')).toBeVisible();
    await expect(page.locator('.ad-time')).toBeVisible();
    await expect(page.locator('.ad-lockt')).toBeVisible();
    const timeText = await page.locator('.ad-time').textContent();
    expect(timeText).toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  test('Series 08 clocks expose Model 1 switcher for future revisions', async ({ page }) => {
    for (const id of ['inyourhands', 'tostop', 'timer', 'timeclock', 'adjust']) {
      await page.goto(`/#/${id}`);
      await expect(page.locator('.ti-switcher')).toBeVisible();
      await expect(page.locator('.ti-btn[data-m="1"]')).toHaveClass(/active/);
      await expect(page.locator('.clk')).toHaveAttribute('data-model', '1');
    }
  });
});

test.describe('Kiosk mode Series 08', () => {
  test('series=8 filter works', async ({ page }) => {
    await page.goto('/?series=8');
    await expect(page.locator('.tile:not(.wall)')).toHaveCount(5);
  });

  test('kiosk=1&series=8 starts with inyourhands clock', async ({ page }) => {
    await page.goto('/?kiosk=1&series=8#/inyourhands');
    await expect(page.locator('body')).toHaveClass(/kiosk/);
    await expect(page.locator('.iyh')).toBeVisible();
  });
});

test.describe('Series 08 fixed time checks', () => {
  test('inyourhands shows midnight correctly', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T00:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });

    await page.goto('/#/inyourhands');
    await expect(page.locator('.iy-time')).toHaveText('00:00:00');
  });

  test('tostop shows on-the-hour time', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T14:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });

    await page.goto('/#/tostop');
    await expect(page.locator('.ts-time')).toHaveText('14:00:00');
  });

  test('timer shows correct until-ding at :45', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T14:00:45');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });

    await page.goto('/#/timer');
    await expect(page.locator('.tr-time')).toHaveText('14:00:45');
    await expect(page.locator('.tr-left')).toHaveText('15s');
  });

  test('timeclock stamps noon correctly', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T12:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });

    await page.goto('/#/timeclock');
    await expect(page.locator('.pk-stamp')).toHaveText('12:00:00');
    await expect(page.locator('.pk-now')).toHaveText('12:00:00');
    await expect(page.locator('.pk-shift')).toHaveText('DAY');
  });

  test('adjust shows calibrated midnight', async ({ page }) => {
    await page.addInitScript(() => {
      const mockDate = new Date('2026-12-20T00:00:00');
      const OriginalDate = Date;
      (window as any).Date = class extends OriginalDate {
        constructor(...args: any[]) {
          if (args.length === 0) return new OriginalDate(mockDate);
          return new (OriginalDate as any)(...args);
        }
        static now() { return mockDate.getTime(); }
      };
    });

    await page.goto('/#/adjust');
    await expect(page.locator('.ad-time')).toHaveText('00:00:00');
  });
});

test.describe('Series 08 viewport fit', () => {
  for (const clock of SERIES_8) {
    test(`Clock ${clock.n}: ${clock.title} content stays in viewport`, async ({ page }) => {
      await page.goto(`/#/${clock.id}`);
      await page.waitForTimeout(300);
      const overflow = await page.evaluate(() => {
        const stage = document.querySelector('.stage');
        const clk = document.querySelector('.clk');
        if (!stage || !clk) return { ok: false, reason: 'missing' };
        const s = stage.getBoundingClientRect();
        const c = clk.getBoundingClientRect();
        const margin = 4;
        return {
          ok: c.left >= s.left - margin &&
              c.top >= s.top - margin &&
              c.right <= s.right + margin &&
              c.bottom <= s.bottom + margin,
          clk: { left: c.left, top: c.top, right: c.right, bottom: c.bottom },
          stage: { left: s.left, top: s.top, right: s.right, bottom: s.bottom },
        };
      });
      expect(overflow.ok).toBeTruthy();
    });
  }
});
