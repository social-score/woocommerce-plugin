import { createRoot } from 'react-dom/client';
import './styles.css';
import { createHost } from './host';
import { OrderBox } from './order-box';

export function mountPanel(root: HTMLElement): void {
	const data = root.dataset;
	const kind = data.kind === 'order' ? 'order' : 'customer';
	const host = createHost({
		restUrl: data.restUrl ?? '',
		nonce: data.nonce ?? '',
		dashboardUrl: data.dashboardUrl ?? '',
		translations: window.socialscoreI18n,
		toastRoot: root,
	});
	createRoot(root).render(<OrderBox host={host} storeId={data.storeId ?? ''} kind={kind} externalId={data.externalId ?? ''} profileUrl={data.profileUrl} appProfileBase={data.appProfileBase} />);
}

document.querySelectorAll<HTMLElement>('.socialscore-panel-root').forEach(mountPanel);
