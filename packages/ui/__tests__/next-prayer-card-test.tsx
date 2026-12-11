/** NextPrayerCard (src/NextPrayerCard.tsx): what it shows, the countdown and its timer, the theme, direction and styles. */
import { act } from 'react';
import { createTheme, darkTheme, formatClock, NextPrayerCard, ThemeProvider } from '../src';
import { render, styleOf } from './support/render';

const asr = { key: 'asr' as const, time: new Date('2026-12-05T15:13:00+01:00') };
const at = (clock: string) => new Date(`2026-12-05T${clock}+01:00`);
const clock = (time: Date) => time.toLocaleTimeString('en-GB', { timeZone: 'Africa/Algiers', hour: '2-digit', minute: '2-digit' });

/** Fake timers from an instant, and a count of the intervals running (React's own timers are timeouts, and not counted). */
function fakeClock(now: Date) {
  jest.useFakeTimers({ now });
  const started = jest.spyOn(globalThis, 'setInterval');
  const stopped = jest.spyOn(globalThis, 'clearInterval');
  return () => started.mock.results.filter((result) => !stopped.mock.calls.some(([id]) => id === result.value)).length;
}

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('NextPrayerCard', () => {
  test('the heading, the prayer, its time and the time left', () => {
    const view = render(<NextPrayerCard next={asr} now={at('13:00:00')} formatTime={clock} />);
    expect(view.texts().map((text) => text.children[0])).toEqual(['Next prayer', 'Asr', '15:13', '2:13:00']);
  });

  test('by default the time is written by formatClock on the place’s clock', () => {
    const view = render(<NextPrayerCard next={asr} now={at('13:00:00')} timeZone="Asia/Riyadh" />);
    expect(view.texts()[2].children[0]).toBe(formatClock(asr.time, 'Asia/Riyadh'));
    expect(formatClock(asr.time, 'Asia/Riyadh')).toMatch(/5:13/);
  });

  test('with a given instant it starts no timer', () => {
    const running = fakeClock(at('13:00:00'));
    render(<NextPrayerCard next={asr} now={at('13:00:00')} />);
    expect(running()).toBe(0);
  });

  test('left to itself it counts down second by second', () => {
    const running = fakeClock(at('15:11:58'));
    const view = render(<NextPrayerCard next={asr} />);
    const countdown = () => view.role('timer')[0].children[0];
    expect(countdown()).toBe('1:02');
    act(() => jest.advanceTimersByTime(1000));
    expect(countdown()).toBe('1:01');
    act(() => jest.advanceTimersByTime(60_000));
    expect(countdown()).toBe('0:01');
    expect(running()).toBe(1);
  });

  test('the timer is stopped when the card leaves the screen', () => {
    const running = fakeClock(at('15:00:00'));
    const view = render(<NextPrayerCard next={asr} />);
    expect(running()).toBe(1);
    view.unmount();
    expect(running()).toBe(0);
  });

  test('and when the host starts giving it the instant', () => {
    const running = fakeClock(at('15:00:00'));
    const view = render(<NextPrayerCard next={asr} />);
    view.rerender(<NextPrayerCard next={asr} now={at('15:03:00')} />);
    expect(running()).toBe(0);
    expect(view.role('timer')[0].children[0]).toBe('10:00');
  });

  test('when the time comes it says so once, and the host passes the following prayer', () => {
    fakeClock(at('15:12:58'));
    const onElapsed = jest.fn();
    const view = render(<NextPrayerCard next={asr} onElapsed={onElapsed} />);
    act(() => jest.advanceTimersByTime(1000));
    expect(onElapsed).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(1000));
    expect(onElapsed).toHaveBeenCalledTimes(1);
    expect(view.role('timer')[0].children[0]).toBe('0:00');
    act(() => jest.advanceTimersByTime(5000));
    expect(onElapsed).toHaveBeenCalledTimes(1);

    view.rerender(<NextPrayerCard next={{ key: 'maghrib', time: at('17:34:00') }} onElapsed={onElapsed} />);
    expect(view.texts()[1].children[0]).toBe('Maghrib');
    expect(view.role('timer')[0].children[0]).toBe('2:20:55');
    expect(onElapsed).toHaveBeenCalledTimes(1);
  });

  test('a time already past shows nothing left, without a handler too', () => {
    const view = render(<NextPrayerCard next={asr} now={at('16:00:00')} />);
    expect(view.role('timer')[0].children[0]).toBe('0:00');
  });

  test('the countdown is written by the function it is given', () => {
    const view = render(<NextPrayerCard next={asr} now={at('13:00:00')} formatCountdown={(ms) => `${Math.round(ms / 60_000)} min`} />);
    expect(view.role('timer')[0].children[0]).toBe('133 min');
  });

  test('a screen reader gets the prayer and its time as one phrase, and the countdown as a timer', () => {
    const view = render(<NextPrayerCard next={asr} now={at('13:00:00')} formatTime={clock} />);
    const phrase = view.all((instance) => instance.props.accessible === true);
    expect(phrase.map((instance) => instance.props.accessibilityLabel)).toEqual(['Next prayer: Asr, 15:13']);
    expect(view.role('timer')).toHaveLength(1);
  });

  test('it wears the theme: the accent as its ground, the ink that goes on it', () => {
    const view = render(<NextPrayerCard next={asr} now={at('13:00:00')} />);
    expect(styleOf(view.top())).toMatchObject({ backgroundColor: '#0B7A5E', borderRadius: 20, padding: 20, gap: 4 });
    expect(view.texts().map((text) => styleOf(text).color)).toEqual(Array(4).fill('#FFFFFF'));
    expect(view.texts().map((text) => styleOf(text).fontSize)).toEqual([12, 22, 17, 40]);
    expect(view.texts().map((text) => styleOf(text).fontWeight)).toEqual(['600', '600', '400', '700']);

    const dark = render(
      <ThemeProvider theme={darkTheme}>
        <NextPrayerCard next={asr} now={at('13:00:00')} />
      </ThemeProvider>,
    );
    expect(styleOf(dark.top()).backgroundColor).toBe('#34C79A');
    expect(styleOf(dark.texts()[1]).color).toBe('#00261B');
  });

  test('a font with a file per weight: each emphasis gets its own family', () => {
    const theme = createTheme({
      typography: {
        fontFamily: { regular: 'Inter_400Regular', medium: 'Inter_600SemiBold', bold: 'Inter_700Bold' },
        fontWeight: { regular: 'normal', medium: 'normal', bold: 'normal' },
      },
    });
    const view = render(
      <ThemeProvider theme={theme}>
        <NextPrayerCard next={asr} now={at('13:00:00')} />
      </ThemeProvider>,
    );
    expect(view.texts().map((text) => styleOf(text).fontFamily)).toEqual([
      'Inter_600SemiBold',
      'Inter_600SemiBold',
      'Inter_400Regular',
      'Inter_700Bold',
    ]);
    expect(view.texts().map((text) => styleOf(text).fontWeight)).toEqual(Array(4).fill('normal'));
  });

  test('with one family only, every emphasis uses it; with none, the system font', () => {
    const one = render(
      <ThemeProvider theme={{ typography: { fontFamily: { regular: 'Inter' } } }}>
        <NextPrayerCard next={asr} now={at('13:00:00')} />
      </ThemeProvider>,
    );
    expect(one.texts().map((text) => styleOf(text).fontFamily)).toEqual(Array(4).fill('Inter'));
    const none = render(<NextPrayerCard next={asr} now={at('13:00:00')} />);
    expect(none.texts().map((text) => 'fontFamily' in styleOf(text))).toEqual(Array(4).fill(false));
  });

  test('Arabic: its own words, right to left, in the Arabic font (numbers stay in the interface font)', () => {
    const view = render(
      <ThemeProvider theme={{ typography: { fontFamily: { regular: 'Inter', arabic: 'Readex' } } }}>
        <NextPrayerCard next={asr} now={at('13:00:00')} lang="ar" formatTime={clock} />
      </ThemeProvider>,
    );
    expect(view.texts().map((text) => text.children[0])).toEqual(['الصلاة القادمة', 'العصر', '15:13', '2:13:00']);
    expect(styleOf(view.top()).direction).toBe('rtl');
    expect(view.texts().map((text) => styleOf(text).fontFamily)).toEqual(['Readex', 'Readex', 'Inter', 'Inter']);
    // The heading and the countdown hug their words, so the card puts them on its start side: the right here.
    expect([0, 3].map((i) => styleOf(view.texts()[i]).alignSelf)).toEqual(['flex-start', 'flex-start']);
    expect(styleOf(render(<NextPrayerCard next={asr} now={at('13:00:00')} />).top()).direction).toBeUndefined();
    expect(styleOf(render(<NextPrayerCard next={asr} now={at('13:00:00')} lang="ar" direction="ltr" />).top()).direction).toBe('ltr');
  });

  test('your own heading and names', () => {
    const view = render(
      <NextPrayerCard next={asr} now={at('13:00:00')} title="Prochaine prière" labels={{ asr: 'Asr (après-midi)' }} formatTime={clock} />,
    );
    expect(
      view
        .texts()
        .map((text) => text.children[0])
        .slice(0, 2),
    ).toEqual(['Prochaine prière', 'Asr (après-midi)']);
    expect(view.all((instance) => instance.props.accessible === true)[0].props.accessibilityLabel).toBe(
      'Prochaine prière: Asr (après-midi), 15:13',
    );
  });

  test('each part takes a style of its own, over the theme', () => {
    const view = render(
      <NextPrayerCard
        next={asr}
        now={at('13:00:00')}
        style={{ backgroundColor: '#1E293B', padding: 12 }}
        titleStyle={{ letterSpacing: 1 }}
        nameStyle={{ fontSize: 28 }}
        timeStyle={{ color: '#94A3B8' }}
        countdownStyle={{ color: '#FBBF24', fontSize: 48 }}
      />,
    );
    expect(styleOf(view.top())).toMatchObject({ backgroundColor: '#1E293B', padding: 12, borderRadius: 20 });
    const [title, name, time, countdown] = view.texts().map(styleOf);
    expect(title).toMatchObject({ letterSpacing: 1, textTransform: 'uppercase', color: '#FFFFFF' });
    expect(name.fontSize).toBe(28);
    expect(time.color).toBe('#94A3B8');
    expect(countdown).toMatchObject({ color: '#FBBF24', fontSize: 48, fontVariant: ['tabular-nums'] });
  });
});
