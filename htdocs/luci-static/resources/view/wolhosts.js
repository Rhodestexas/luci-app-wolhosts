'use strict';
'require view';
'require form';
'require fs';
'require uci';
'require ui';
'require rpc';
'require tools.widgets as widgets';

var callHostHints = rpc.declare({
	object: 'luci-rpc',
	method: 'getHostHints',
	expect: { '': {} }
});

function normalizeMac(v) {
	return (v || '').trim().replace(/-/g, ':').toUpperCase();
}

function validMac(v) {
	return /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(v);
}

function notify(message, level) {
	ui.addNotification(null, E('p', [message]), level);
}

function wakeTarget(section_id) {
	var mac = normalizeMac(uci.get('wolhosts', section_id, 'mac'));
	var iface = uci.get('wolhosts', section_id, 'iface') || 'br-lan';
	var label = uci.get('wolhosts', section_id, 'label') || '';

	if (!validMac(mac)) {
		notify(_('该设备的 MAC 地址无效'), 'error');
		return;
	}

	return fs.exec('/usr/bin/etherwake', ['-D', '-i', iface, mac]).then(function(res) {
		if (res.code != 0) {
			notify(_('唤醒失败：') + (res.stderr || ('exit ' + res.code)), 'error');
		} else {
			notify(_('已向 %s 发送唤醒包').format(mac) + (label ? '（' + label + '）' : ''), 'info');
		}
	}).catch(function(err) {
		notify(_('唤醒失败：') + String(err), 'error');
	});
}

return view.extend({
	load: function() {
		return L.resolveDefault(callHostHints(), {});
	},

	render: function(hosts) {
		hosts = hosts || {};

		var m = new form.Map('wolhosts', _('高级网络唤醒'),
			_('保存常用设备，一键发送 Wake-on-LAN 魔术包。'));

		var s = m.section(form.GridSection, 'target', _('设备列表'));
		s.addremove = true;
		s.anonymous = true;
		s.sortable = true;
		s.nodescriptions = true;

		var o = s.option(form.Value, 'label', _('设备名称'));
		o.rmempty = false;
		o.placeholder = _('例如：书房电脑');
		o.validate = function(section_id, value) {
			if (!(value || '').trim())
				return _('请输入设备名称');
			return true;
		};

		o = s.option(form.Value, 'mac', _('MAC 地址'), _('可直接输入，或从局域网在线主机列表中选择'));
		o.rmempty = false;
		o.placeholder = 'AA:BB:CC:DD:EE:FF';
		L.sortedKeys(hosts).forEach(function(mac) {
			var h = hosts[mac] || {};
			var name = h.name || L.toArray(h.ipaddrs || h.ipv4)[0] || '';
			o.value(mac, E('span', [name ? name + ' (' + mac + ')' : mac]));
		});
		o.validate = function(section_id, value) {
			if (!validMac(normalizeMac(value)))
				return _('MAC 地址格式无效，应为 AA:BB:CC:DD:EE:FF');
			return true;
		};

		o = s.option(widgets.DeviceSelect, 'iface', _('唤醒网卡'), _('发送魔术包的网卡接口'));
		o.rmempty = false;
		o.default = 'br-lan';
		o.noaliases = true;

		// 在原生行操作列前追加“唤醒”按钮
		var origRenderRowActions = Object.getPrototypeOf(s).renderRowActions;
		s.renderRowActions = function(section_id, more_label, trEl) {
			var td = origRenderRowActions.call(this, section_id, more_label, trEl);
			var div = td.querySelector('div');
			var btn = E('button', {
				'type': 'button',
				'class': 'btn cbi-button cbi-button-action',
				'title': _('发送 Wake-on-LAN 魔术包'),
				'disabled': this.map.readonly || null,
				'click': function(ev) {
					ev.preventDefault();
					ev.stopPropagation();
					if (!m.readonly)
						return wakeTarget(section_id);
				}
			}, _('唤醒'));

			if (div)
				div.insertBefore(btn, div.firstChild);
			else
				td.appendChild(btn);

			return td;
		};

		return m.render();
	}
});
