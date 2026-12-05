import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import LearningPaths from './LearningPaths';
import { $habitData } from '../../lib/stores/habitsStore';
import { createEmptyData, loadData } from '../../lib/storage/storage';
import { initializeLearning, learningPaths, requiredSteps, lessonKey } from '../../lib/learning';
const path = learningPaths[0];
const [first, second] = path.stages;
beforeEach(()=>{localStorage.clear(); history.replaceState(null,'','/learning'); $habitData.set(initializeLearning(createEmptyData()));});
afterEach(cleanup);
describe('guided study plan',()=>{
  it('shows real material, solutions and a disabled checkpoint until evidence is supplied',()=>{
    render(<LearningPaths/>);
    const article = screen.getByRole('article');
    const resource = first.resources[0];
    expect(within(article).getByRole('link',{name:new RegExp(resource.title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))})).toHaveAttribute('href',resource.url);
    expect(within(article).getByText('Ver explicación de la respuesta')).toBeInTheDocument();
    const finish = within(article).getByRole('button',{name:/Cerrar módulo/});
    expect(finish).toBeDisabled();
    for(const checkbox of within(article).getAllByRole('checkbox')) fireEvent.click(checkbox);
    expect(finish).toBeDisabled();
    fireEvent.change(within(article).getByRole('textbox'),{target:{value:'Practiqué en dos sesiones. Me costó un paso y lo corregí sin copiar la solución.'}});
    expect(finish).toBeEnabled();
    fireEvent.click(finish);
    expect(within(article).getByRole('button',{name:/Reabrir módulo/})).toBeInTheDocument();
    expect(loadData().learning![path.id].notes?.[first.id]).toContain('Practiqué');
    expect($habitData.get().logs).toHaveLength(0);
  });
  it('guides the next activity without adding habit minutes',()=>{
    render(<LearningPaths/>);
    expect(screen.getByRole('link',{name:/TU SIGUIENTE PASO/})).toHaveAttribute('href',`#${first.id}-material`);
    fireEvent.click(screen.getByRole('checkbox',{name:/Trabajé el material/}));
    expect(screen.getByRole('link',{name:/TU SIGUIENTE PASO/})).toHaveAttribute('href',`#${first.id}-practice`);
    expect($habitData.get().logs).toHaveLength(0);
  });
  it('keeps the syllabus collapsed and closes it after selecting a lesson',()=>{
    vi.stubGlobal('requestAnimationFrame',()=>0);
    render(<LearningPaths/>);
    const summary = screen.getByText(/Ver temario completo/);
    const details = summary.closest('details')!;
    expect(details.open).toBe(false);
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    fireEvent.click(within(screen.getByRole('navigation',{name:new RegExp(`Módulos de ${path.title}`)})).getByRole('button',{name:new RegExp(second.title)}));
    expect(details.open).toBe(false);
    expect(screen.getByRole('heading',{name:second.title})).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
  it('opens the path from the URL and saves notes per lesson',()=>{
    history.replaceState(null,'','/learning?path='+path.id);
    render(<LearningPaths/>);
    expect(screen.getByRole('heading',{name:first.title})).toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox'),{target:{value:'Ejecuté el ejemplo, corregí el primer error y revisé las variables.'}});
    expect(loadData().learning![path.id].notes?.[first.id]).toContain('primer error');
  });
  it('hides the path switcher when there is a single path',()=>{
    render(<LearningPaths/>);
    expect(screen.queryByRole('button',{name:new RegExp(`^${path.symbol}`)})).not.toBeInTheDocument();
  });
  it('resumes the first unfinished module after reload and shows legacy notice',()=>{
    const data = $habitData.get(); const lesson = first;
    data.learning![path.id] = {...data.learning![path.id],completed:['0-0',...requiredSteps(lesson),lessonKey(lesson,'checkpoint')],notes:{[lesson.id]:'Una evidencia concreta de más de treinta caracteres, con errores y resultados.'}};
    $habitData.set({...data});
    render(<LearningPaths/>);
    expect(screen.getByRole('heading',{name:second.title})).toBeInTheDocument();
    expect(screen.getByText(/Conservamos 1 marcas/)).toBeInTheDocument();
  });
});
