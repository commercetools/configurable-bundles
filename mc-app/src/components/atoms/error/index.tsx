import { Heading, Stack, Text } from '@commercetools/nimbus';

type ErrorStateProps = {
  title: string;
  message?: string;
};

export default function Error({ title, message }: ErrorStateProps) {
  return (
    <Stack
      direction="row"
      gap="400"
      alignItems="center"
      justifyContent="center"
    >
      <Stack direction="column" gap="400" alignItems="center">
        <Heading data-testid="error-message" as="h2" size="lg">
          {title}
        </Heading>
        {message && <Text>{message}</Text>}
      </Stack>
    </Stack>
  );
}
Error.displayName = 'ErrorState';
