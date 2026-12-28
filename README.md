# Skill 书架 · SkillShelf

面向 Windows 的 Codex 技能管理器。把个人技能、系统内置技能、插件技能和全局 `AGENTS.md` 放在同一个本地页面，方便查用途、写备注、编辑正文和回看变更。

[下载 Windows x64 版](https://github.com/sailingZ/SkillShelf/releases/latest/download/SkillShelf.exe) · [查看版本与校验值](https://github.com/sailingZ/SkillShelf/releases)

![Skill 书架的本地清单，示例数据](preview.png)

## 使用

1. 安装 [Git for Windows](https://gitforwindows.org/)，确保命令行能运行 `git --version`。建议安装 [Codex CLI](https://developers.openai.com/codex/cli/) 并完成登录。
2. 把下载的 `SkillShelf.exe` 放入一个固定的、可写的个人目录。双击启动，程序会在默认浏览器打开本地页面。发布版无需另装 Node.js 或 Python。
3. 点击技能查看正文，点笔记图标写备注。用 Ctrl+K 搜索名称、用途、备注和正文，Ctrl+S 保存修改。规则检查入口会生成一段可复制到 Codex 的检查提示词。

程序只监听本机回环地址。关闭所有页面约一小时后，后台服务自动退出。更新前请保留程序旁边的「书架数据」目录。

## 功能与边界

- **清单和编辑**　扫描 `~/.agents/skills`、`~/.codex/skills` 和 `~/.codex/AGENTS.md`。通过 Codex CLI 读取可发现的插件。个人主文档可编辑，保存会直接修改原文件。系统和插件正文只读。
- **备注与版本**　手写备注和分类独立保存。首次扫描创建本地 Git 历史，可查看差异和载入旧版。程序只记录扫描时看见的版本，无法恢复两次扫描之间的中间状态。脚本、图片、参考资料等配套文件不在历史范围内。
- **Codex 概括**　默认关闭。可单篇生成，或为之后新增、修改的个人技能和全局规则开启自动概括。依赖支持非交互模式的 `codex.exe` 和 ChatGPT 登录。操作会把文档及差异片段发送给 OpenAI，消耗 Codex 用量。长文会截断，生成的说明可能不准确。
- **GitHub 同步**　默认不推送。可通过 Git Credential Manager 手动推送至自己的私有仓库，使用独立的 `codex-shelf` 分支。请先检查所有历史版本，可能包含敏感信息。这是单向推送，未实现远端拉取或自动合并。

请勿公开「书架数据」。该目录包含本地版本库、备注、使用设置和运行信息。请将它与程序源码仓库分开保存。

## 从源码构建

在 Windows x64、Python 3.11、Node.js 24 和 Git for Windows 下验证过。在项目根目录打开 PowerShell，执行 `.\build.ps1`。脚本按锁文件安装前端依赖并创建 Python 虚拟环境，生成 `dist/SkillShelf.exe`。

前端使用 React、Lucide、@uiw/react-md-editor 和 rehype-sanitize，后端使用 Python、PyYAML、Git 和 Codex CLI。依赖许可见 [第三方声明](THIRD_PARTY_NOTICES.txt)。
