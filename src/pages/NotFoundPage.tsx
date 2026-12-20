import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      description="The page you requested does not exist in AC Care."
      action={
        <Link to="/">
          <Button variant="primary">Return to Dashboard</Button>
        </Link>
      }
    />
  );
}
