import { LoadingSpinner, Stack } from '@commercetools/nimbus';

const Loading = () => (
  <Stack direction="row" alignItems="center" justifyContent="center">
    <LoadingSpinner data-testid="loading" />
  </Stack>
);
Loading.displayName = 'LoadingState';

export default Loading;
