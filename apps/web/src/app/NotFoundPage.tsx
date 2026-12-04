import { Button } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { PageHeader } from '../ui';

export function NotFoundPage() {
  return (
    <PageHeader
      title="Page not found"
      subtitle="The page you asked for does not exist."
      actions={
        <Button component={RouterLink} to="/cases" variant="contained">
          Go to cases
        </Button>
      }
    />
  );
}
