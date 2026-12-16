include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-wolhosts
PKG_VERSION:=1.0.0
PKG_RELEASE:=1

PKG_LICENSE:=MIT
PKG_LICENSE_FILES:=LICENSE
PKG_MAINTAINER:=Rhodestexas

LUCI_TITLE:=Advanced Wake-on-LAN hosts manager for LuCI (AI-generated)
LUCI_DESCRIPTION:=AI-generated project. Save a list of hosts with MAC and network interface, then wake them with one click in LuCI.
LUCI_DEPENDS:=+etherwake +rpcd
LUCI_PKGARCH:=all

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
