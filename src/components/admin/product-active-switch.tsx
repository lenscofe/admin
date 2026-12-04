import { useSetProductActive } from "@/api/hooks/products";
import { errorMessage } from "@/api/errors";
import { useToast } from "@/components/ui/toast-context";
import { Switch } from "./switch";

/** Shows or hides a coffee on the website and Mini App. The list updates optimistically. */
export function ProductActiveSwitch({ id, active, name }: { id: string; active: boolean; name: string }) {
  const toast = useToast();
  const mutation = useSetProductActive();
  return (
    <Switch
      checked={active}
      disabled={mutation.isPending}
      label={`Show ${name} on the website`}
      onChange={(isActive) =>
        mutation.mutate(
          { id, isActive },
          {
            onSuccess: () => toast.show(isActive ? `${name} is now on the website.` : `${name} is hidden.`),
            onError: (err) => toast.show(errorMessage(err), "error"),
          },
        )
      }
    />
  );
}
