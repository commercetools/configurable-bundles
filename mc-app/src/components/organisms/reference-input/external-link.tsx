import { Icon, Link, Stack } from '@commercetools/nimbus';
import { OpenInNew } from '@commercetools/nimbus-icons';
import { ReactNode } from 'react';
import { useHistory } from 'react-router-dom';

interface ExternalLinkProps {
  /** Path inside the Merchant Center, e.g. `/my-project/products/123`. */
  to: string;
  /** Text of the link. Without it, the link is just the icon. */
  children?: ReactNode;
  'aria-label'?: string;
}

/**
 * Link to a Merchant Center page that opens in a new tab, with the "open in new tab" icon. It
 * points to the same address a router `Link` to `to` would, as the router knows where the app
 * is mounted.
 */
export const ExternalLink = ({
  to,
  children,
  'aria-label': ariaLabel,
}: ExternalLinkProps) => {
  const history = useHistory();
  return (
    <Link
      href={history.createHref({ pathname: to })}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={children ? ariaLabel : ariaLabel ?? 'Open in Merchant Center'}
    >
      <Stack as="span" direction="row" alignItems="center" gap="100">
        {children}
        <Icon as={OpenInNew} size="xs" />
      </Stack>
    </Link>
  );
};
