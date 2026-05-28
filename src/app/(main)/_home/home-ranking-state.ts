export type HomeRankingPanelState = 'loading' | 'error' | 'empty' | 'ready';

type HomeRankingPanelStateInput = {
  errorMessage: string | null;
  isLoading: boolean;
  itemCount: number;
};

export function getHomeRankingPanelState(input: HomeRankingPanelStateInput): HomeRankingPanelState {
  if (input.isLoading) {
    return 'loading';
  }
  if (input.itemCount > 0) {
    return 'ready';
  }
  if (input.errorMessage !== null) {
    return 'error';
  }
  return 'empty';
}
