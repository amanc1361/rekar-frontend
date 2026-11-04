import { FormKeyboardNavigation } from '@/components/keyboard/FormKeyboardNavigation';
import { GlobalButtonShortcuts } from '@/components/keyboard/GlobalButtonShortcuts';
import { NumericInputGuard } from '@/components/keyboard/NumericInputGuard';
import { ConfirmDialogHost } from '@/components/ui/ConfirmDialog';

/** Interactive helpers used by authenticated operational surfaces, not marketing pages. */
export function AppInteractionProviders() {
  return (
    <>
      <GlobalButtonShortcuts />
      <FormKeyboardNavigation />
      <NumericInputGuard />
      <ConfirmDialogHost />
    </>
  );
}
