/** Reading plans and progress. */
import {
  juzCompletion,
  juzRange,
  juzStartPage,
  PAGE_COUNT,
  pageRange,
  planDailyShare,
  planDays,
  planTarget,
  QUARTER_COUNT,
  quarterRange,
  quranProgress,
  quranRange,
  rangeLength,
  rangeProgress,
  readingPlan,
  surahRange,
  VERSE_COUNT,
  verseIndex,
  versesRemaining,
} from '../src';

describe('plan maths', () => {
  it('counts the days of a goal', () => {
    expect(planDays({ days: 30 })).toBe(30);
    expect(planDays({ perDay: 20 })).toBe(31);
    expect(planDays({ perDay: 604 })).toBe(1);
    expect(planDays({ perDay: 4 }, 240)).toBe(60);
    expect(planDays({ perDay: 20 }, 100)).toBe(5);
    expect(planDays({ perDay: 0 })).toBe(604);
  });

  it('gives the daily share of a goal', () => {
    expect(planDailyShare({ days: 30 })).toBe(21);
    expect(planDailyShare({ days: 7 })).toBe(87);
    expect(planDailyShare({ perDay: 20 })).toBe(20);
    expect(planDailyShare({ days: 30 }, 240)).toBe(8);
    expect(planDailyShare({ days: 0 })).toBe(604);
  });

  it('gives what is due by the end of each day', () => {
    expect(planTarget({ days: 30 }, 0)).toBe(0);
    expect(planTarget({ days: 30 }, 1)).toBe(20);
    expect(planTarget({ days: 30 }, 4)).toBe(81);
    expect(planTarget({ days: 30 }, 30)).toBe(604);
    expect(planTarget({ days: 30 }, 45)).toBe(604);
    expect(planTarget({ perDay: 20 }, 1)).toBe(20);
    expect(planTarget({ perDay: 20 }, 30)).toBe(600);
    expect(planTarget({ perDay: 20 }, 31)).toBe(604);
    expect(planTarget({ days: 10 }, 5, 100)).toBe(50);
    expect(planTarget({ days: 0 }, 1)).toBe(604);
  });

  it('never goes back from one day to the next and ends at the total', () => {
    for (const days of [1, 7, 29, 30, 60, 365, 700]) {
      let before = 0;
      for (let day = 1; day <= days; day++) {
        const due = planTarget({ days }, day);
        expect(due).toBeGreaterThanOrEqual(before);
        before = due;
      }
      expect(before).toBe(PAGE_COUNT);
    }
  });
});

describe('reading plans', () => {
  it('plans a khatma in 30 days by page', () => {
    const plan = readingPlan({ days: 30 });
    expect(plan).toHaveLength(30);
    expect(plan[0]).toEqual({ day: 1, from: 1, to: 20, range: { first: { surah: 1, ayah: 1 }, last: pageRange(20).last } });
    expect(plan[29]).toMatchObject({ day: 30, to: 604 });
    expect(plan[29].range.last).toEqual({ surah: 114, ayah: 6 });
    plan.forEach((day, i) => {
      expect(day.day).toBe(i + 1);
      expect(day.to).toBe(planTarget({ days: 30 }, day.day));
      if (i > 0) expect(day.from).toBe(plan[i - 1].to + 1);
    });
  });

  it('plans by a fixed amount a day, the last day shorter', () => {
    const plan = readingPlan({ perDay: 20 });
    expect(plan).toHaveLength(31);
    expect(plan[30]).toMatchObject({ day: 31, from: 601, to: 604 });
    expect(plan.slice(0, 30).every((day) => day.to - day.from === 19)).toBe(true);
  });

  it('plans by quarter', () => {
    const plan = readingPlan({ perDay: 8 }, { unit: 'quarter' });
    expect(plan).toHaveLength(30);
    // Eight quarters are one juz.
    plan.forEach((day) => expect(day.range).toEqual(juzRange(day.day)));
    expect(readingPlan({ days: 60 }, { unit: 'quarter' })[59]).toEqual({
      day: 60,
      from: 237,
      to: 240,
      range: { first: quarterRange(237).first, last: quarterRange(240).last },
    });
  });

  it('plans a part of the Quran by verse', () => {
    const kahf = surahRange(18);
    const plan = readingPlan({ days: 7 }, { unit: 'verse', from: verseIndex(18, 1), to: verseIndex(18, 110) });
    expect(plan).toHaveLength(7);
    expect(plan[0].range.first).toEqual(kahf.first);
    expect(plan[6].range.last).toEqual(kahf.last);
    expect(plan.reduce((sum, day) => sum + rangeLength(day.range), 0)).toBe(110);
    expect(readingPlan({ days: 1 }, { unit: 'verse' })[0].range).toEqual(quranRange());
  });

  it('plans a part of the mushaf by page', () => {
    const plan = readingPlan({ perDay: 5 }, { from: juzStartPage(30), to: 604 });
    expect(plan).toHaveLength(5);
    expect(plan[0]).toMatchObject({ day: 1, from: 582, to: 586 });
    expect(plan[4]).toMatchObject({ day: 5, from: 602, to: 604 });
    expect(readingPlan({ days: 1 }, { from: 42, to: 42 })).toEqual([{ day: 1, from: 42, to: 42, range: pageRange(42) }]);
  });

  it('leaves out the days with nothing to read', () => {
    const plan = readingPlan({ days: 10 }, { from: 1, to: 4 });
    expect(plan.map((day) => day.day)).toEqual([2, 4, 7, 9]);
    expect(plan.map((day) => day.from)).toEqual([1, 2, 3, 4]);
    expect(plan.every((day) => day.from === day.to)).toBe(true);
  });

  it('rejects a goal or a part that makes no plan', () => {
    expect(() => readingPlan({ days: 0 })).toThrow('A reading goal must be a whole number from 1, got 0');
    expect(() => readingPlan({ perDay: 2.5 })).toThrow('A reading goal must be a whole number from 1, got 2.5');
    expect(() => readingPlan({ days: NaN })).toThrow(RangeError);
    expect(() => readingPlan({ days: 30 }, { from: 0 })).toThrow('Page to start at must be a whole number from 1 to 604, got 0');
    expect(() => readingPlan({ days: 30 }, { to: 605 })).toThrow('Page to end at must be a whole number from 1 to 604, got 605');
    expect(() => readingPlan({ days: 30 }, { unit: 'quarter', to: QUARTER_COUNT + 1 })).toThrow('Quarter to end at');
    expect(() => readingPlan({ days: 30 }, { unit: 'verse', from: VERSE_COUNT + 1 })).toThrow('Verse index to start at');
    expect(() => readingPlan({ days: 30 }, { from: 10, to: 9 })).toThrow('A plan must not end before it starts, got 10 to 9');
  });
});

describe('progress', () => {
  it('measures a place in the whole Quran', () => {
    expect(quranProgress(114, 6)).toBe(1);
    expect(quranProgress(1, 1)).toBe(1 / VERSE_COUNT);
    expect(quranProgress(2, 255)).toBe(262 / VERSE_COUNT);
    expect(() => quranProgress(2, 287)).toThrow(RangeError);
  });

  it('measures a place in a range', () => {
    expect(rangeProgress(surahRange(18), 18, 55)).toBe(0.5);
    expect(rangeProgress(surahRange(18), 18, 110)).toBe(1);
    expect(rangeProgress(surahRange(18), 18, 1)).toBe(1 / 110);
    expect(rangeProgress(juzRange(2), 1, 1)).toBe(0);
    expect(rangeProgress(juzRange(2), 3, 1)).toBe(1);
    expect(rangeProgress(quranRange(), 2, 255)).toBe(quranProgress(2, 255));
    expect(() => rangeProgress(surahRange(18), 18, 111)).toThrow(RangeError);
  });

  it('counts the verses left', () => {
    expect(versesRemaining(1, 1)).toBe(6235);
    expect(versesRemaining(114, 6)).toBe(0);
    expect(versesRemaining(18, 100, surahRange(18))).toBe(10);
    expect(versesRemaining(18, 110, surahRange(18))).toBe(0);
    expect(versesRemaining(1, 1, surahRange(18))).toBe(110);
    expect(versesRemaining(19, 1, surahRange(18))).toBe(0);
    expect(() => versesRemaining(18, 111)).toThrow(RangeError);
  });

  it('measures each juz for a number of pages read', () => {
    expect(juzCompletion(0)).toEqual(Array.from({ length: 30 }, () => 0));
    expect(juzCompletion(604)).toEqual(Array.from({ length: 30 }, () => 1));
    expect(juzCompletion(21).slice(0, 2)).toEqual([1, 0]);
    expect(juzCompletion(31).slice(0, 3)).toEqual([1, 0.5, 0]);
    expect(juzCompletion(593)[29]).toBe(12 / 23);
    expect(juzCompletion(-5)[0]).toBe(0);
    expect(juzCompletion(9999)[29]).toBe(1);
  });
});
