# RP-Hub 小说导出

[打开安装页](https://yydcm-129.github.io/rp-hub-novel-export/)

用原来保存小说的 Via 浏览器添加安装页上的脚本，再打开 [RP-Hub 小说页](https://sta1n156.github.io/RP-Hub/novel/)，点击右下角的「导出小说」。支持按本导出原始 RP-Hub JSON，或导出墨韵可导入的 JSON；下载不兼容时可复制 JSON。

安装页和 RP-Hub 不在同一网站，不能直接读取原站缓存。脚本在原站读取本机的小说库，不上传小说，也不读取独立的 API 设置。

## 关闭、停用和删除

- 点面板右上角的「×」只会关闭面板。
- 点面板里的「停用导出插件」，入口在刷新后也不会出现。要恢复，在安装页点「重新启用」。
- 要彻底删除，在 Via 的脚本设置中删除「RP-Hub 小说缓存导出」。这不会清除小说。

原项目：[STA1N156/RP-Hub](https://github.com/STA1N156/RP-Hub)。本仓只部署导出工具，不包含 RP-Hub 原站文件。
