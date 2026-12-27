import type { ComponentProps, ReactNode } from 'react';
import { useId } from 'react';
import InputError from '@/components/input-error';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { Option } from '@/types';

type FieldProps = {
    label: string;
    hint?: string;
    error?: string;
    className?: string;
};

function Field({
    id,
    label,
    hint,
    error,
    className,
    children,
}: FieldProps & { id: string; children: ReactNode }) {
    return (
        <div className={cn('grid grid-cols-1 content-start gap-2', className)}>
            <Label htmlFor={id}>{label}</Label>
            {children}
            {hint && !error && (
                <p id={`${id}-note`} className="text-xs text-muted-foreground">
                    {hint}
                </p>
            )}
            <InputError id={`${id}-note`} message={error} />
        </div>
    );
}

export function TextField({
    label,
    hint,
    error,
    className,
    onChange,
    ...props
}: FieldProps &
    Omit<ComponentProps<'input'>, 'onChange'> & {
        onChange: (value: string) => void;
    }) {
    const id = useId();

    return (
        <Field {...{ id, label, hint, error, className }}>
            <Input
                id={id}
                dir={props.value ? 'auto' : undefined}
                aria-invalid={error ? true : undefined}
                aria-describedby={hint || error ? `${id}-note` : undefined}
                onChange={(event) => onChange(event.target.value)}
                {...props}
            />
        </Field>
    );
}

export function TextareaField({
    label,
    hint,
    error,
    className,
    onChange,
    ...props
}: FieldProps &
    Omit<ComponentProps<'textarea'>, 'onChange'> & {
        onChange: (value: string) => void;
    }) {
    const id = useId();

    return (
        <Field {...{ id, label, hint, error, className }}>
            <Textarea
                id={id}
                dir={props.value ? 'auto' : undefined}
                aria-invalid={error ? true : undefined}
                aria-describedby={hint || error ? `${id}-note` : undefined}
                onChange={(event) => onChange(event.target.value)}
                {...props}
            />
        </Field>
    );
}

export function SelectField({
    label,
    hint,
    error,
    className,
    value,
    options,
    placeholder,
    disabled,
    onChange,
}: FieldProps & {
    value: string;
    options: Option[];
    placeholder?: string;
    disabled?: boolean;
    onChange: (value: string) => void;
}) {
    const id = useId();

    return (
        <Field {...{ id, label, hint, error, className }}>
            <Select value={value} onValueChange={onChange} disabled={disabled}>
                <SelectTrigger
                    id={id}
                    className="w-full"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={hint || error ? `${id}-note` : undefined}
                >
                    <SelectValue placeholder={placeholder} />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    );
}

export function CheckboxField({
    label,
    hint,
    error,
    className,
    checked,
    disabled,
    onChange,
}: FieldProps & {
    checked: boolean;
    disabled?: boolean;
    onChange: (checked: boolean) => void;
}) {
    const id = useId();

    return (
        <div className={cn('flex items-start gap-3', className)}>
            <Checkbox
                id={id}
                className="mt-0.5"
                checked={checked}
                disabled={disabled}
                aria-invalid={error ? true : undefined}
                aria-describedby={hint || error ? `${id}-note` : undefined}
                onCheckedChange={(state) => onChange(state === true)}
            />
            <div className="grid min-w-0 gap-1 wrap-anywhere">
                <Label htmlFor={id} dir="auto" className="leading-5">
                    {label}
                </Label>
                {hint && (
                    <p
                        id={error ? undefined : `${id}-note`}
                        className="text-xs text-muted-foreground"
                        dir="auto"
                    >
                        {hint}
                    </p>
                )}
                <InputError id={`${id}-note`} message={error} />
            </div>
        </div>
    );
}

export function FormSection({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: ReactNode;
}) {
    return (
        <section className="space-y-4 rounded-xl border p-4 md:p-6">
            <div>
                <h2 className="font-medium">{title}</h2>
                {description && (
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {children}
        </section>
    );
}
