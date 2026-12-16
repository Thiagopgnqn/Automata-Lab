const FIRST_VISIT_TOUR_KEY = 'automata-lab:v1:onboarding-seen';

export function hasSeenFirstVisitTour(): boolean {
  try {
    return window.localStorage.getItem(FIRST_VISIT_TOUR_KEY) === '1';
  } catch {
    return false;
  }
}

export function markFirstVisitTourSeen(): void {
  try {
    window.localStorage.setItem(FIRST_VISIT_TOUR_KEY, '1');
  } catch {
    // Si localStorage no está disponible, seguimos sin bloquear la app.
  }
}
