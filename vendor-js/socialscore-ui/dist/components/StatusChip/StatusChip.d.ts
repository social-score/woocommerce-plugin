import type { HTMLAttributes, ReactElement, ReactNode } from 'react';
export type StatusLevel = 'ok' | 'warning' | 'stop';
export interface StatusChipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
    level: StatusLevel;
    /** What is measured or its verdict, for example "Fraud risk" or "Low". */
    label: ReactNode;
    /** An optional number or detail after the label. */
    value?: ReactNode;
}
/** A status as icon, colour and words together: the icon and the level word carry it without colour. */
export declare function StatusChip({ level, label, value, className, ...rest }: StatusChipProps): ReactElement;
