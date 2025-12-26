import { parseBP, parseTemp, parseAge, analyzePatients } from './ksense-assessment.js';

describe('parseBP', () => {
  test('high BP (stage 2 hypertension) returns 3', () => {
    expect(parseBP('150/95')).toBe(3);
  });
  test('stage 1 hypertension returns 2', () => {
    expect(parseBP('135/85')).toBe(2);
  });
  test('elevated BP returns 1', () => {
    expect(parseBP('125/75')).toBe(1);
  });
  test('normal BP returns 0', () => {
    expect(parseBP('110/70')).toBe(0);
  });
  test('invalid BP returns null', () => {
    expect(parseBP('invalid')).toBe(null);
    expect(parseBP('')).toBe(null);
  });
});

describe('parseTemp', () => {
  test('high fever returns 2', () => {
    expect(parseTemp(102)).toBe(2);
  });
  test('low fever returns 1', () => {
    expect(parseTemp(100)).toBe(1);
  });
  test('normal temp returns 0', () => {
    expect(parseTemp(98.6)).toBe(0);
  });
  test('non-number returns null', () => {
    expect(parseTemp('invalid')).toBe(null);
  });
});

describe('parseAge', () => {
  test('age > 65 returns 2', () => {
    expect(parseAge(70)).toBe(2);
  });
  test('age 40-65 returns 1', () => {
    expect(parseAge(50)).toBe(1);
  });
  test('age < 40 returns 0', () => {
    expect(parseAge(30)).toBe(0);
  });
  test('invalid age returns null', () => {
    expect(parseAge('invalid')).toBe(null);
  });
});

describe('analyzePatients', () => {
  test('identifies high risk patients (total score >= 4)', () => {
    const patients = [
      { patient_id: '1', blood_pressure: '150/95', temperature: 102, age: 70 }, // 3 + 2 + 2 = 7 >=4
      { patient_id: '2', blood_pressure: '120/80', temperature: 98.6, age: 30 } // 0 + 0 + 0 = 0
    ];
    const result = analyzePatients(patients);
    expect(result.highRisk).toEqual(['1']);
  });

  test('identifies fever patients (temp score >=1)', () => {
    const patients = [
      { patient_id: '1', temperature: 102 },
      { patient_id: '2', temperature: 98.6 }
    ];
    const result = analyzePatients(patients);
    expect(result.fever).toEqual(['1']);
  });

  test('identifies data issues (null scores)', () => {
    const patients = [
      { patient_id: '1', blood_pressure: 'invalid', temperature: 98.6, age: 30 },
      { patient_id: '2', blood_pressure: '120/80', temperature: 'invalid', age: 30 }
    ];
    const result = analyzePatients(patients);
    expect(result.dataIssues).toEqual(['1', '2']);
  });
});