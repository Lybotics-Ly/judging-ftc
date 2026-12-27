import { useEffect, useRef } from 'react';

const invalidControl =
    '[aria-invalid="true"], [data-invalid] [role="checkbox"]';

export function useFocusFirstError(errors: object) {
    const form = useRef<HTMLFormElement>(null);

    useEffect(() => {
        form.current?.querySelector<HTMLElement>(invalidControl)?.focus();
    }, [errors]);

    return form;
}
