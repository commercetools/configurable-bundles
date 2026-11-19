import type { ReactNode } from 'react';
import { Switch, Route, useRouteMatch } from 'react-router-dom';
import { Box } from '@commercetools/nimbus';
import SchemasRoute from './schemas.route';
import BundleListRoute from './bundle-list.route';
import BundleRoute from './bundle.route';
import CreateBundleRoute from './create-bundle.route';
import SchemaRoute from './schema.route';
import CreateSchemaRoute from './create-schema.route';

type ApplicationRoutesProps = {
  children?: ReactNode;
};
const ApplicationRoutes = (_props: ApplicationRoutesProps) => {
  const match = useRouteMatch();

  return (
    <Box padding="600">
      <Switch>
        <Route path={`${match.path}/schema/new`}>
          <CreateSchemaRoute linkToWelcome={match.url} />
        </Route>
        <Route path={`${match.path}/schema/:id`}>
          <SchemaRoute linkToWelcome={match.url} />
        </Route>
        <Route path={`${match.path}/schemas`}>
          <SchemasRoute linkToWelcome={match.url} />
        </Route>
        <Route path={`${match.path}/bundle/new`}>
          <CreateBundleRoute linkToWelcome={match.url} />
        </Route>
        <Route path={`${match.path}/bundle/:key`}>
          <BundleRoute linkToWelcome={match.url} />
        </Route>
        <Route>
          <BundleListRoute linkToWelcome={match.url} />
        </Route>
      </Switch>
    </Box>
  );
};
ApplicationRoutes.displayName = 'ApplicationRoutes';

export default ApplicationRoutes;
