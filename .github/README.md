# DSH YZ · ChatGPT 多工作空间版

在 DeepSeek Harness（DSH）里用自己的 ChatGPT 账号登录。选模型时，可以直接从模型旁的标签看出这次使用哪个工作空间。

**[下载第七版安装包（.tgz）](https://github.com/yzyzyzyzyzyzyzyzyz/dsh-yz-chatgpt-siwc/raw/refs/heads/main/downloads/dsh-chatgpt-siwc-2.3.1-workspaces.7.tgz)** · [中文说明](../README.zh-CN.md) · [English guide](../README.md) · [反馈问题](https://github.com/yzyzyzyzyzyzyzyzyz/dsh-yz-chatgpt-siwc/issues)

## 安装与登录

1. 点击上方下载链接，保留 `.tgz` 文件，不要解压。GitHub 的 **Code → Download ZIP** 下载的是源码，不是插件安装包。
2. 在 DSH 插件管理器中选用下载的本地安装包。若已安装同名插件，请先保存当前任务，再更新；不要同时启用两个副本。
3. 在插件设置里登录 ChatGPT，在浏览器中完成授权。需要多个账号时，点击 **添加工作空间** 并为每个账号设置容易辨认的备注。
4. 在聊天框的模型菜单中选择带有对应备注的模型。标为 **默认** 的选项会跟随默认账号。

> 这个版本保留了上游插件标识 `dsh-chatgpt-siwc`。请核对版本为 `2.3.1-workspaces.7`。从 npm 直接按包名安装，得到的是上游发布的版本。

## 这个版本有什么不同？

| 功能 | 使用方式 |
| --- | --- |
| 多工作空间 | 手动选择账号，不合并额度，也不会在失败后切到其他账号。建议为不同工作空间分别新建会话，避免发送之前的对话和附件。 |
| 模型与推理强度 | 每 5 分钟检查过期目录，也可点击 **刷新所有工作空间**。每个账号只显示其目录提供的固定档位。 |
| 网络设置 | 可以使用系统代理、手动 HTTP / SOCKS5 代理或直连。 |
| 图片输入 | 支持向具备图像能力的模型发送图片及工具返回的图片。 |

当前套餐接口拒绝了原生持续模式所需的 `clock` 工具。旧会话如果选中了“持续”，请改选 `max` 等可用的固定档位。

## 版本与来源

- 本项目是基于 [calisweetleaf/dsh-siwc-native](https://github.com/calisweetleaf/dsh-siwc-native/tree/07b9cd41ea72561e43f3c413e9055bae5d5138e7) 的独立修改版，保留原作者署名及 [MIT 许可证](../LICENSE)。不代表 OpenAI 或 DeepSeek 官方。
- 安装包 SHA-256：`50ff4714f74701e401fdc1da826438e35b29c90bd49b5acf7e45781941511f07`。
- 提交问题时请隐去账号、令牌、授权链接和代理密码。不要上传本机账号文件。

<details>
<summary>从源码构建</summary>

在项目根目录使用 Node.js 22.19+（22.x）或 Node.js 24+ 和 npm：

```sh
npm ci
npm run typecheck
npm test
npm pack
```

</details>
