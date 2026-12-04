import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ConnectScreen, PluginProvider } from '@socialscore/plugin-core';
import { createHost } from '../../src/js/host';

const config = { restUrl: 'https://shop.test/wp-json/socialscore/v1/proxy', nonce: 'n0nce', dashboardUrl: 'https://shop.test/wp-admin/admin.php?page=socialscore' };

describe('shared screens inside the WooCommerce host', () => {
	it('ConnectScreen offers the connect URL', () => {
		const url = 'https://shop.test/wp-admin/admin-post.php?action=socialscore_connect_start&_wpnonce=x';
		const host = { ...createHost(config), navigate: jest.fn() };
		render(
			<PluginProvider host={host} storeId="">
				<ConnectScreen connectUrl={url} />
			</PluginProvider>
		);
		fireEvent.click(screen.getByRole('button'));
		expect(host.navigate).toHaveBeenCalledWith(url);
	});
});
