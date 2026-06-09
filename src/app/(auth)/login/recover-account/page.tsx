import { AuthPageShell } from '../_components/AuthPageShell';
import { RecoverAccountClient } from '../_components/RecoverAccountClient';

export default function RecoverAccountPage() {
  return (
    <AuthPageShell>
      <RecoverAccountClient />
    </AuthPageShell>
  );
}
