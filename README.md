# luci-app-wolhosts（高级网络唤醒）

> **🤖 AI 项目声明**：本项目代码与文档由 AI（OpenCode 大模型助手）根据用户需求生成与维护，未经人工完整审计。请在使用前自行审查代码与安全性。

为 OpenWrt 24.10 的 JS/ucode LuCI 提供 Wake-on-LAN 设备列表管理功能。已在 ImmortalWrt 24.10.4 上测试安装、配置读取和隔离网卡发包，未测试物理设备开机。

原生 `luci-app-wol` 每次唤醒都需要手动选择或填写 MAC；本插件把常用设备保存成列表，在 LuCI 中一键唤醒。

## 特性

- 保存多台待唤醒设备（名称、MAC、网卡）
- 添加设备时从局域网在线主机列表自动补全 MAC
- 使用 LuCI 原生 `DeviceSelect` 选择发送魔术包的网卡接口
- 一键发送 Wake-on-LAN 魔术包，无需重复输入 MAC
- 支持设备行的编辑、删除、拖动排序
- 设备列表保存在 `/etc/config/wolhosts`，由 `opkg` 作为配置文件管理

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

## 安装和升级

以下命令在电脑上执行，请将 `192.168.1.1` 换成路由器地址。路由器应已能正常使用 LuCI。`scp -O` 适用于使用新版 OpenSSH 客户端连接没有 SFTP 服务的 OpenWrt。

### 升级前先备份

**已有用户请先将配置备份到电脑，再直接安装新版本。不要先卸载旧包，也不要加 `--force-reinstall` 或 `--force-maintainer`。** 从旧源码构建的 `1.0.0-r1` 没有声明配置文件，强制重装会先移除旧包及设备列表。GitHub `v1` 附带的 `1.0.0-1` 已声明配置文件，两者的打包方式不同。

```sh
scp -O root@192.168.1.1:/etc/config/wolhosts "./wolhosts-$(date +%Y%m%d-%H%M%S).bak"
```

确认备份成功后再继续。首次安装无需备份。

### 方式一：安装 IPK（推荐）

在存放 `1.0.1-r2` 安装包的目录执行。自行编译的方法见下文。请勿安装旧的 `1.0.1-r1` 草稿包，该包可能将共享目录的权限改为 `0700`，使系统服务无法正常运行。

```sh
scp -O luci-app-wolhosts_1.0.1-r2_all.ipk root@192.168.1.1:/tmp/
ssh root@192.168.1.1 'opkg update && opkg install /tmp/luci-app-wolhosts_1.0.1-r2_all.ipk'
```

如果 `opkg` 提示新配置另存为 `/etc/config/wolhosts-opkg`，原设备列表仍在 `/etc/config/wolhosts`。不要用默认配置覆盖它。重新登录并强制刷新 LuCI 后，在「服务」菜单中打开「高级网络唤醒」。

### 方式二：手动部署（无需编译）

在本仓库根目录执行。以下命令只复制视图、菜单和权限文件；配置文件仅在首次安装时创建。手动部署的文件不受 `opkg` 管理，请勿与 IPK 安装混用。

```sh
(
set -e
router=root@192.168.1.1
ssh "$router" 'opkg update && opkg install etherwake &&
    mkdir -p /www/luci-static/resources/view /usr/share/luci/menu.d /usr/share/rpcd/acl.d'
scp -O htdocs/luci-static/resources/view/wolhosts.js "${router}:/www/luci-static/resources/view/"
scp -O root/usr/share/luci/menu.d/luci-app-wolhosts.json "${router}:/usr/share/luci/menu.d/"
scp -O root/usr/share/rpcd/acl.d/luci-app-wolhosts.json "${router}:/usr/share/rpcd/acl.d/"
ssh "$router" 'set -e
    chmod 0644 /www/luci-static/resources/view/wolhosts.js \
        /usr/share/luci/menu.d/luci-app-wolhosts.json \
        /usr/share/rpcd/acl.d/luci-app-wolhosts.json
    if [ ! -e /etc/config/wolhosts ]; then
        cat > /etc/config/wolhosts
    fi
    rm -f /tmp/luci-indexcache*
    /etc/init.d/rpcd restart' < root/etc/config/wolhosts
)
```

重新登录并强制刷新 LuCI。此过程无需重启 Web 服务器。

## 从源码编译

在已准备好 `luci` 和 `packages` feeds 的 OpenWrt 24.10 源码根目录中执行：

```sh
git clone https://github.com/Rhodestexas/luci-app-wolhosts.git package/luci-app-wolhosts
make menuconfig
```

进入 **LuCI → Applications → luci-app-wolhosts**，按需选择并保存：

- `<M>`：生成独立 IPK。执行 `make package/luci-app-wolhosts/compile V=s`，产物位于 `bin/packages/<arch>/base/luci-app-wolhosts_*.ipk`。
- `<*>`：将插件直接集成进固件，随后执行完整的固件编译。

## 依赖和权限

- `etherwake`（发送魔术包）
- `luci-base`、`rpcd`
- `luci-app-wolhosts` 的只读权限允许查看设备和主机提示；编辑列表和唤醒设备需要写权限。插件的可执行文件授权限于 `/usr/bin/etherwake`。
- 非管理员账号还需具备 LuCI 的基础权限。若网卡信息不完整，请核对账号的 `luci-base-network-status` 读取权限。

## 配置示例

`/etc/config/wolhosts`：

```
config target 'lan_pc'
	option label '书房电脑'
	option mac 'AA:BB:CC:DD:EE:FF'
	option iface 'br-lan'
```

## 许可

MIT
