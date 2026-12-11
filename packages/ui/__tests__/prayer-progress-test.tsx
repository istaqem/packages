/** PrayerProgress (src/PrayerProgress.tsx): the names, the bar, the countdown and its timer, words, direction and styles. */
import { act } from 'react';
import type { TestInstance } from 'test-renderer';
import { createTheme, darkTheme, formatClock, PrayerProgress, ThemeProvider } from '../src';
import { ALGIERS_ZONE, TIMES } from './support/fixtures';
import { childOf, render, styleOf, textOf } from './support/render';

// Algiers, 5 December 2026: Dhuhr at 12:40, Asr at 15:13 (currentAndNext of @istaqem/prayer at 13:00).
const live = { current: 'dhuhr' as const, currentStart: TIMES.dhuhr, next: { key: 'asr' as const, time: TIMES.asr } };
const at = (clock: string) => new Date(`2026-12-05T${clock}+01:00`);
const clock = (time: Date) => time.toLocaleTimeString('en-GB', { timeZone: ALGIERS_ZONE, hour: '2-digit', minute: '2-digit' });

function parts(view: ReturnType<typeof render>) {
  const [top, bar, bottom] = view.top().children as TestInstance[];
  return {
    name: childOf(top, 0),
    countdown: childOf(top, 1),
    bar,
    fill: childOf(bar, 0),
    bottom,
    began: childOf(bottom, 0),
    next: childOf(bottom, 1),
  };
}

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('PrayerProgress', () => {
  test('the current prayer, the time left, a bar between the two times, and the two times under it', () => {
    const view = render(<PrayerProgress {...live} now={at('13:00:00')} formatTime={clock} />);
    const { name, countdown, fill, began, next } = parts(view);
    expect(textOf(name)).toBe('Dhuhr');
    expect(textOf(countdown)).toBe('2:13:00');
    // 20 minutes of 153.
    expect(styleOf(fill).width).toBe('13%');
    expect(textOf(began)).toBe('12:40');
    expect(textOf(next)).toBe('Asr 15:13');
  });

  test('the bar runs from empty at the start to full at the end, and stays inside', () => {
    const width = (time: string) => styleOf(parts(render(<PrayerProgress {...live} now={at(time)} />)).fill).width;
    expect(width('12:40:00')).toBe('0%');
    expect(width('13:56:30')).toBe('50%');
    expect(width('15:13:00')).toBe('100%');
    expect(width('11:00:00')).toBe('0%');
    expect(width('18:00:00')).toBe('100%');
  });

  test('by default the times are written by formatClock on the place’s clock', () => {
    const { began, next } = parts(render(<PrayerProgress {...live} now={at('13:00:00')} timeZone="Asia/Riyadh" />));
    expect(textOf(began)).toBe(formatClock(TIMES.dhuhr, 'Asia/Riyadh'));
    expect(textOf(next)).toBe(`Asr ${formatClock(TIMES.asr, 'Asia/Riyadh')}`);
    expect(formatClock(TIMES.dhuhr, 'Asia/Riyadh')).toMatch(/2:40/);
  });

  test('a card in the theme, with the countdown in the accent', () => {
    const view = render(<PrayerProgress {...live} now={at('13:00:00')} />);
    expect(styleOf(view.top())).toMatchObject({
      backgroundColor: '#FFFFFF',
      borderColor: 'transparent',
      borderRadius: 20,
      padding: 16,
      gap: 8,
    });
    const { name, countdown, bar, began } = parts(view);
    expect(styleOf(name)).toMatchObject({ fontSize: 17, fontWeight: '600', color: '#000000', flexShrink: 1 });
    expect(styleOf(countdown)).toMatchObject({ fontSize: 17, color: '#0B7A5E', fontVariant: ['tabular-nums'] });
    expect(styleOf(bar)).toMatchObject({ height: 6, backgroundColor: 'rgba(120,120,128,0.12)' });
    expect(styleOf(began)).toMatchObject({ fontSize: 13, color: 'rgba(60,60,67,0.6)' });
    const dark = render(
      <ThemeProvider theme={darkTheme}>
        <PrayerProgress {...live} now={at('13:00:00')} />
      </ThemeProvider>,
    );
    expect(styleOf(dark.top()).backgroundColor).toBe(darkTheme.colors.card);
    expect(styleOf(parts(dark).fill).backgroundColor).toBe(darkTheme.colors.accent);
  });

  test('a screen reader gets the bar as progress named after the current prayer, a timer, and the next prayer as one phrase', () => {
    const { bar, countdown, bottom } = parts(render(<PrayerProgress {...live} now={at('13:00:00')} formatTime={clock} />));
    expect(bar.props).toMatchObject({
      role: 'progressbar',
      accessibilityLabel: 'Dhuhr',
      accessibilityValue: { min: 0, max: 100, now: 13 },
    });
    expect(countdown.props.role).toBe('timer');
    expect(bottom.props).toMatchObject({ accessible: true, accessibilityLabel: 'Asr 15:13' });
  });

  test('left to itself it reads the clock every second, and stops when it leaves', () => {
    jest.useFakeTimers({ now: at('15:12:57') });
    const started = jest.spyOn(globalThis, 'setInterval');
    const stopped = jest.spyOn(globalThis, 'clearInterval');
    const onElapsed = jest.fn();
    const view = render(<PrayerProgress {...live} onElapsed={onElapsed} />);
    expect(textOf(parts(view).countdown)).toBe('0:03');
    act(() => jest.advanceTimersByTime(2000));
    expect(textOf(parts(view).countdown)).toBe('0:01');
    expect(onElapsed).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(1000));
    expect(textOf(parts(view).countdown)).toBe('0:00');
    expect(onElapsed).toHaveBeenCalledTimes(1);
    expect(styleOf(parts(view).fill).width).toBe('100%');
    view.unmount();
    expect(started.mock.results.filter((result) => !stopped.mock.calls.some(([id]) => id === result.value))).toHaveLength(0);
  });

  test('given the instant it starts no timer, and it works without onElapsed', () => {
    jest.useFakeTimers({ now: at('13:00:00') });
    const started = jest.spyOn(globalThis, 'setInterval');
    const view = render(<PrayerProgress {...live} now={at('16:00:00')} />);
    expect(started).not.toHaveBeenCalled();
    expect(textOf(parts(view).countdown)).toBe('0:00');
  });

  test('Arabic names, right to left, in the Arabic font; your own names and your own countdown', () => {
    const view = render(
      <ThemeProvider theme={{ typography: { fontFamily: { regular: 'Inter', arabic: 'Readex' } } }}>
        <PrayerProgress {...live} now={at('13:00:00')} lang="ar" formatTime={clock} />
      </ThemeProvider>,
    );
    expect(textOf(parts(view).name)).toBe('الظهر');
    expect(textOf(parts(view).next)).toBe('العصر 15:13');
    expect(styleOf(view.top()).direction).toBe('rtl');
    expect(styleOf(parts(view).name).fontFamily).toBe('Readex');
    expect(styleOf(parts(view).countdown).fontFamily).toBe('Inter');
    const own = render(
      <PrayerProgress
        {...live}
        now={at('13:00:00')}
        labels={{ dhuhr: 'Öğle' }}
        formatTime={clock}
        formatCountdown={(ms) => `${Math.round(ms / 60000)} min`}
        direction="rtl"
      />,
    );
    expect(textOf(parts(own).name)).toBe('Öğle');
    expect(textOf(parts(own).next)).toBe('Asr 15:13');
    expect(textOf(parts(own).countdown)).toBe('133 min');
    expect(styleOf(own.top()).direction).toBe('rtl');
  });

  test('each part takes a style of its own, over the theme', () => {
    const theme = createTheme({ spacing: { lg: 24 } });
    const view = render(
      <ThemeProvider theme={theme}>
        <PrayerProgress
          {...live}
          now={at('13:00:00')}
          barHeight={3}
          style={{ margin: 8 }}
          nameStyle={{ fontSize: 20 }}
          countdownStyle={{ color: '#111111' }}
          barStyle={{ marginVertical: 2 }}
          detailStyle={{ fontStyle: 'italic' }}
        />
      </ThemeProvider>,
    );
    const { name, countdown, bar, began, next } = parts(view);
    expect(styleOf(view.top())).toMatchObject({ padding: 24, margin: 8 });
    expect(styleOf(name).fontSize).toBe(20);
    expect(styleOf(countdown).color).toBe('#111111');
    expect(styleOf(bar)).toMatchObject({ height: 3, marginVertical: 2 });
    expect(styleOf(began).fontStyle).toBe('italic');
    expect(styleOf(next).fontStyle).toBe('italic');
  });
});
