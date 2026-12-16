# luci-app-wolhosts（高级网络唤醒）

> **🤖 AI 项目声明**：本项目代码与文档由 AI（OpenCode 大模型助手）根据用户需求生成与维护，未经人工完整审计。请在使用前自行审查代码与安全性。

为 OpenWrt / ImmortalWrt 24.10（新版 JS/ucode LuCI 架构）提供的 Wake-on-LAN 设备列表管理插件。

原生 `luci-app-wol` 每次唤醒都需要手动选择或填写 MAC；本插件把常用设备保存成列表，在 LuCI 中一键唤醒。

## 特性

- 保存多台待唤醒设备（名称、MAC、网卡）
- 添加设备时从局域网在线主机列表自动补全 MAC
- 使用 LuCI 原生 `DeviceSelect` 选择发送魔术包的网卡接口
- 一键发送 Wake-on-LAN 魔术包，无需重复输入 MAC
- 支持设备行的编辑、删除、拖动排序
- 配置保存在 `/etc/config/wolhosts`，升级/重装不丢失

## 界面位置

安装后在 LuCI 中进入：**服务 → 高级网络唤醒**

## 文件结构

```
luci-app-wolhosts/
├── Makefile
├── htdocs/luci-static/resources/view/wolhosts.js
└── root/
    ├── etc/config/wolhosts
    └── usr/share/
        ├── luci/menu.d/luci-app-wolhosts.json
        └── rpcd/acl.d/luci-app-wolhosts.json
```

## 安装

### 方式一：手动部署到路由器（无需编译）

```sh
scp -r htdocs root root@192.168.1.1:/
ssh root@192.168.1.1 '/etc/init.d/rpcd restart; /etc/init.d/uwsgi restart; rm -f /tmp/luci-indexcache*'
```

刷新 LuCI（建议 Ctrl+F5）后即可在「服务」菜单看到 **高级网络唤醒**。

### 方式二：编译为 ipk

将本仓库放进 OpenWrt 源码的 `package/` 目录：

```sh
cd openwrt/package
git clone https://github.com/<your-account>/luci-app-wolhosts.git
cd ..
make package/luci-app-wolhosts/compile V=s
```

产物位于 `bin/packages/<arch>/base/luci-app-wolhosts_*.ipk`，上传后执行：

```sh
opkg install /tmp/luci-app-wolhosts_*.ipk
/etc/init.d/rpcd restart
```

### 方式三：集成进固件

在源码根目录执行 `make menuconfig`，进入：

```
LuCI
  └── Applications
        └── <M> luci-app-wolhosts
```

## 依赖

- `etherwake`（发送魔术包）
- `luci-base`、`rpcd`
- 仅支持 OpenWrt / ImmortalWrt 24.10 新版 LuCI（JS/ucode 视图）；旧版 Lua/CBI 的 23.05 不兼容

## 配置示例

`/etc/config/wolhosts`：

```
config target 'lan-pc'
	option label '书房电脑'
	option mac 'AA:BB:CC:DD:EE:FF'
	option iface 'br-lan'
```

## 许可

MIT
