import { toast } from 'sonner';

export function toastErrors(errors: Record<string, string>): void {
    const message = Object.values(errors)[0];

    if (message) {
        toast.error(message);
    }
}
