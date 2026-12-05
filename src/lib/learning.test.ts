import { beforeEach, describe, expect, it } from 'vitest';
import { initializeLearning, retireRemovedPaths, learningPaths, lessonKey, requiredSteps, pathSummary, canCompleteLesson, isLessonComplete } from './learning';
import { createEmptyData, isHabitTrackerData, loadData } from './storage/storage';
import { $habitData, replaceAllData, toggleLearningTask, archiveHabit, saveLearningNote } from './stores/habitsStore';
import { parseBackup, serializeBackup } from './storage/backup';
const P = learningPaths[0].id;
const first = learningPaths[0].stages[0];
const note = '2026-10-25: practiqué un diálogo, corregí saludos y necesito repasar la pronunciación.';
beforeEach(() => { localStorage.clear(); $habitData.set(createEmptyData()); });
describe('learning integration', () => {
  it('adds paths once and preserves existing habits and logs', () => {
    const old = { ...createEmptyData(), habits: [{id:'reading', name:'Leer', unit:'boolean' as const, color:'progress', createdAt:'2026-01-01', archived:false}], logs: [{habitId:'reading',date:'2026-10-24',value:1}] };
    const next = initializeLearning(old);
    expect(next.habits).toHaveLength(1 + learningPaths.length);
    expect(next.habits[0]).toEqual(old.habits[0]);
    expect(next.logs).toEqual(old.logs);
    expect(initializeLearning(next)).toBe(next);
  });
  it('reuses a matching study habit without changing its goal or archive state', () => {
    const old = {...createEmptyData(), habits:[{id:'en',name:`Aprender ${learningPaths[0].title.toLowerCase()}`,unit:'duration' as const,unitLabel:'minutos',dailyGoal:7,color:'progress',createdAt:'2026-01-01',archived:true}]};
    const next = initializeLearning(old);
    expect(next.habits).toHaveLength(learningPaths.length);
    expect(next.learning?.[P].habitId).toBe('en');
    expect(next.habits[0]).toEqual(old.habits[0]);
  });
  it('persists practice without adding study minutes and supports undo', () => {
    replaceAllData(initializeLearning(createEmptyData()));
    toggleLearningTask(P,lessonKey(first,'material'));
    expect(loadData().learning?.[P].completed).toEqual([lessonKey(first,'material')]);
    expect($habitData.get().logs).toEqual([]);
    toggleLearningTask(P,lessonKey(first,'material'));
    expect($habitData.get().learning?.[P].completed).toEqual([]);
  });
  it('requires material, practice, recall, criteria and evidence to close a module', () => {
    replaceAllData(initializeLearning(createEmptyData()));
    const checkpoint = lessonKey(first,'checkpoint');
    toggleLearningTask(P,checkpoint);
    expect($habitData.get().learning![P].completed).not.toContain(checkpoint);
    for (const step of requiredSteps(first)) toggleLearningTask(P,step);
    expect(canCompleteLesson(first,$habitData.get().learning![P])).toBe(false);
    saveLearningNote(P,first.id,note);
    toggleLearningTask(P,checkpoint);
    expect(isLessonComplete(first,$habitData.get().learning![P])).toBe(true);
    expect(pathSummary(learningPaths[0],$habitData.get().learning![P]).complete).toBe(1);
    toggleLearningTask(P,lessonKey(first,'recall'));
    expect(isLessonComplete(first,$habitData.get().learning![P])).toBe(false);
    expect($habitData.get().learning![P].completed).not.toContain(checkpoint);
    expect($habitData.get().logs).toEqual([]);
  });
  it('reopens a module when evidence is removed', () => {
    replaceAllData(initializeLearning(createEmptyData()));
    for (const step of requiredSteps(first)) toggleLearningTask(P,step);
    saveLearningNote(P,first.id,note);
    toggleLearningTask(P,lessonKey(first,'checkpoint'));
    saveLearningNote(P,first.id,'');
    expect(isLessonComplete(first,loadData().learning![P])).toBe(false);
  });
  it('preserves legacy marks without assigning them to different lessons', () => {
    const old = initializeLearning(createEmptyData());
    old.learning![P].completed = ['0-0','0-1','0-2','0-3','unknown'];
    replaceAllData(old);
    expect(initializeLearning(old)).toBe(old);
    expect(pathSummary(learningPaths[0],old.learning![P]).percent).toBe(0);
    expect(loadData().learning![P].completed).toEqual(old.learning![P].completed);
  });
  it('preserves notes and archived/deleted habit state across backup roundtrip', () => {
    replaceAllData(initializeLearning(createEmptyData()));
    saveLearningNote(P,first.id,note);
    const data = $habitData.get();
    archiveHabit(data.learning![P].habitId);
    const next = initializeLearning($habitData.get());
    expect(next.habits).toHaveLength(learningPaths.length);
    expect(next.habits.find(h => h.id === data.learning![P].habitId)?.archived).toBe(true);
    expect(next.learning![P].notes?.[first.id]).toBe(note);
    expect(parseBackup(serializeBackup(next))).toEqual({ok:true,data:next});
  });
  it('accepts old backups and rejects malformed progress and notes', () => {
    expect(parseBackup(serializeBackup(createEmptyData())).ok).toBe(true);
    expect(isHabitTrackerData({...createEmptyData(),learning:{[P]:{completed:'invalid'}}})).toBe(false);
    expect(isHabitTrackerData({...createEmptyData(),learning:{[P]:{habitId:'x',completed:[],notes:{foo:42}}}})).toBe(false);
  });
  it('has unique stable lesson IDs and actionable material for every module', () => {
    const ids = learningPaths.flatMap(p=>p.stages.map(s=>s.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const path of learningPaths) for (const lesson of path.stages) {
      expect(lesson.resources.length).toBeGreaterThan(0);
      expect(lesson.practice.length).toBeGreaterThanOrEqual(3);
      expect(lesson.criteria).toHaveLength(3);
      expect(lesson.hours[1]).toBeGreaterThanOrEqual(lesson.hours[0]);
      for (const resource of lesson.resources) expect(new URL(resource.url).protocol).toBe('https:');
    }
  });
});
describe('retired paths', () => {
  const now = new Date('2026-11-30T12:00:00.000Z');
  const withOld = () => {
    const data = initializeLearning(createEmptyData());
    return { ...data,
      habits: [...data.habits, { id:'ja', name:'Aprender japonés', unit:'duration' as const, unitLabel:'minutos', dailyGoal:15, color:'progress', createdAt:'2026-01-01', archived:false }],
      logs: [{ habitId:'ja', date:'2026-11-01', value:20 }],
      learning: { ...data.learning, japanese: { habitId:'ja', completed:['v2:ja-kana:material'], notes:{ 'ja-kana':'Practiqué hiragana con tarjetas.' } } } };
  };
  it('archives the habit of a removed path once and keeps its history', () => {
    const next = retireRemovedPaths(withOld(), now);
    expect(next.habits.find(h => h.id === 'ja')?.archived).toBe(true);
    expect(next.logs).toEqual([{ habitId:'ja', date:'2026-11-01', value:20 }]);
    expect(next.learning!.japanese).toMatchObject({ completed:['v2:ja-kana:material'], retiredAt: now.toISOString() });
    expect(next.learning!.japanese.notes?.['ja-kana']).toContain('hiragana');
  });
  it('does nothing for active paths or after the first run', () => {
    const fresh = initializeLearning(createEmptyData());
    expect(retireRemovedPaths(fresh, now)).toBe(fresh);
    const once = retireRemovedPaths(withOld(), now);
    expect(retireRemovedPaths(once, now)).toBe(once);
  });
  it('respects a habit the person reactivated later', () => {
    const once = retireRemovedPaths(withOld(), now);
    const reactivated = { ...once, habits: once.habits.map(h => h.id === 'ja' ? { ...h, archived:false } : h) };
    expect(retireRemovedPaths(reactivated, now)).toBe(reactivated);
  });
});
