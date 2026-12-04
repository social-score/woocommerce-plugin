import type { ReactElement, ReactNode } from 'react';
export type BoxState = 'ready' | 'empty' | 'locked' | 'sample-blurred' | 'no_pixel';
export interface BoxProps {
    title: string;
    state?: BoxState;
    /** Where "View details" goes. Without it the link is not drawn. */
    href?: string;
    linkLabel?: string;
    onLinkClick?: () => void;
    /**
     * `ready`: the real content. `sample-blurred`: made-up teaser content shown blurred under the
     * upgrade prompt. In `locked`, `empty` and `no_pixel` the children are never rendered.
     */
    children?: ReactNode;
    emptyText?: ReactNode;
    noPixelText?: ReactNode;
    lockedDescription?: ReactNode;
    requiredPlan?: string;
    upgradeHref?: string;
    onUpgrade?: () => void;
    headingLevel?: 2 | 3 | 4 | 5;
    className?: string;
}
/** Blurred sample content under an upgrade prompt. Only ever pass made-up content as `children`. */
export declare function LockedPreview({ title, description, requiredPlan, upgradeHref, onUpgrade, headingLevel, children, }: {
    title: ReactNode;
    description?: ReactNode;
    requiredPlan?: string;
    upgradeHref?: string;
    onUpgrade?: () => void;
    headingLevel?: 2 | 3 | 4 | 5;
    children?: ReactNode;
}): ReactElement;
/** One dashboard box: a title, a "View details" link and one of five states. */
export declare function Box({ title, state, href, linkLabel, onLinkClick, children, emptyText, noPixelText, lockedDescription, requiredPlan, upgradeHref, onUpgrade, headingLevel, className, }: BoxProps): ReactElement;
