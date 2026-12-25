export type RuntimeMessage =
  | { type: 'ND_TOGGLE_INSPECTOR' }
  | { type: 'ND_STOP_INSPECTOR' }
  | { type: 'ND_GET_STATUS' }
  | { type: 'ND_TOGGLE_TIMER' }
  | { type: 'ND_RESET_TIMER' }
  | { type: 'ND_TOGGLE_RULER' }
  | { type: 'ND_OPEN_OPTIONS'; tab?: string };

export interface ContentStatusResponse {
  ok: boolean;
  inspectorActive: boolean;
  timerRunning: boolean;
  bionicAppliedCount: number;
  hostname: string;
}
