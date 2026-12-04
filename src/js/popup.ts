import './popup.css';

/**
 * Opens the popup that the server rendered (hidden) and reports what the shopper does with it. It keeps no cookie and
 * writes nothing to the device. The events go to the plugin's own route with the signature the server printed.
 */
const FOCUSABLE = 'button, a[href], [tabindex]:not([tabindex="-1"])';

export function setupPopup(root: HTMLElement): void {
	const dialog = root.querySelector<HTMLElement>('[role="dialog"]');
	if (!dialog) {
		return;
	}
	const data = root.dataset;
	const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
	let closed = false;

	const send = (type: 'shown' | 'dismissed' | 'opted_out'): void => {
		const body = JSON.stringify({
			popup_id: data.popupId ?? '',
			type,
			cart_token: data.cartToken ?? '',
			customer_id: data.customerId ?? '',
			exp: data.exp ?? '',
			sig: (type === 'shown' ? data.sigShown : type === 'dismissed' ? data.sigDismissed : data.sigOptedOut) ?? '',
		});
		// The REST nonce keeps a logged-in customer logged in for the request; without it WordPress treats the request as nobody's
		// and WooCommerce drops the customer's session. A guest has none.
		const headers: Record<string, string> = { 'Content-Type': 'application/json' };
		if (data.nonce) {
			headers['X-WP-Nonce'] = data.nonce;
		}
		try {
			void fetch(data.eventUrl ?? '', { method: 'POST', headers, body, credentials: 'same-origin', keepalive: true }).catch(() => undefined);
		} catch {
			// A failed report must never break the shop page.
		}
	};

	const close = (type: 'dismissed' | 'opted_out'): void => {
		if (closed) {
			return;
		}
		closed = true;
		send(type);
		root.hidden = true;
		document.removeEventListener('keydown', onKey, true);
		previous?.focus();
	};

	function onKey(event: KeyboardEvent): void {
		if (event.key === 'Escape') {
			event.preventDefault();
			close('dismissed');
			return;
		}
		if (event.key !== 'Tab') {
			return;
		}
		const items = Array.from(dialog!.querySelectorAll<HTMLElement>(FOCUSABLE));
		if (items.length === 0) {
			event.preventDefault();
			return;
		}
		const first = items[0];
		const last = items[items.length - 1];
		if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	}

	root.querySelectorAll<HTMLElement>('[data-ss-action]').forEach((el) => {
		el.addEventListener('click', (event) => {
			event.preventDefault();
			close(el.dataset.ssAction === 'opted_out' ? 'opted_out' : 'dismissed');
		});
	});
	root.querySelector('.socialscore-popup-backdrop')?.addEventListener('click', () => close('dismissed'));
	document.addEventListener('keydown', onKey, true);

	root.hidden = false;
	dialog.focus();
	send('shown');
}

const root = document.getElementById('socialscore-popup');
if (root) {
	setupPopup(root);
}
