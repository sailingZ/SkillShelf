# Skill 书架 · SkillShelf

面向 Windows 的 Codex 技能管理器。把个人技能、系统内置技能、插件技能和持久规则放在同一个本地页面，方便查用途、写备注、编辑正文和回看变更。

[下载 Windows x64 版](https://github.com/sailingZ/SkillShelf/releases/latest/download/SkillShelf.exe) · [查看版本与校验值](https://github.com/sailingZ/SkillShelf/releases)

![Skill 书架的本地清单，示例数据](preview.png)

## 使用

1. 安装 [Git for Windows](https://gitforwindows.org/)，确保命令行能运行 `git --version`。建议安装 [Codex CLI](https://developers.openai.com/codex/cli/) 并完成登录。
2. 把下载的 `SkillShelf.exe` 放入一个固定的、可写的个人目录。双击启动，程序会在默认浏览器打开本地页面。发布版无需另装 Node.js 或 Python。
3. 点击技能查看正文，点笔记图标写备注。用 Ctrl+K 搜索名称、用途、备注和正文，Ctrl+S 保存修改。规则检查入口会生成一段可复制到 Codex 的检查提示词。

程序只监听本机回环地址。关闭所有页面约一小时后，后台服务自动退出。更新前请保留程序旁边的「书架数据」目录。

## 分类与常用 · 1.3.0

- 在「个人技能」和「所有技能」按分类浏览，每类先显示 4 个。点分类标题折叠，点下方「再显示」看剩余技能。左侧个人分类可以直接查看完整列表。
- 点星标加入「我的常用」。列表优先显示手写备注，没有备注时显示用途概括。点开详情查看完整内容和最近变化。
- 搜索覆盖所有分类，包括折叠项。默认检索名称、用途、分类、备注、变化摘要和路径，勾选「含正文」可搜索全文。
- 星标、分类展开状态和列表或卡片视图保存在本机设置中，不会产生文档版本。

## Windows 桌面启动 · 1.2.1

技能清单与自动概括共用 Codex CLI 定位。桌面没有配置 Codex PATH 时会尝试桌面客户端的版本目录和 npm 安装目录。检测到的 CLI 会先运行版本检查，辅助命令的搜索路径仅传给子进程。用 python -m unittest test_cli test_memory test_rules 运行本地回归测试。

## Codex 记忆 · 1.2

点击侧栏「Codex 记忆」查看本机记录。支持按来源筛选、关键词搜索、正文高亮、章节跳转和复制。页面在前台且未打开详情、未搜索时定期刷新，也可手动刷新。

- 记忆功能、生成和使用状态来自本机配置。单次对话可能另有设置。刚启用时显示 0 条并不表示发生故障，符合条件的对话会在后台整理。详见 [Codex 记忆说明](https://learn.chatgpt.com/docs/customization/memories)。
- 单独读取 Codex 主目录里的 memories 和 memories_v2 文本文档，以及本机兼容的 memories_*.sqlite 中的 stage1_outputs。每条计数代表一份文档或一条提取记录。提取材料不一定已被后续对话采用。
- 只读查看，不读取对话日志，不调用模型分析记忆，不把记忆收录到书架 Git 版本库或 GitHub 同步。请留意复制的文字可能包含个人信息。不显示 ChatGPT 网页端记忆。忽略目录链接和大于 4 MB 的单个条目。本地存储格式改变时可能只能读取部分内容。
- 安装 PyYAML 后，运行 python -m unittest test_memory test_rules 即可验证扫描、搜索、历史隔离和只读保护。

## 持久规则 · 1.1

「全部规则」按文件汇总全局、项目、子目录和对话工作目录的规则。相同的 ChatGPT 项目镜像合并显示并保留原路径。镜像和只读文件可写个人备注，原文只读。已登记的项目文件同时出现在工作目录视图时，只维护一份历史。

扫描范围来自当前用户的本机 Codex 配置、项目目录索引、对话工作路径和手动加入的目录。只按目录统计本地线程数，不读取聊天正文。数量表示该目录曾用于多少个对话，不代表每个对话都加载了这份文件。

- 识别 `AGENTS.md`、`AGENTS.override.md` 和项目配置中的备用文档名。每层优先使用非空的覆盖文件。对话里的临时要求不会自动写到文件。
- 扫描会跳过常见依赖目录、缓存、目录链接、网络路径和书架的历史副本。只读取不超过 2.5 MB 的 UTF-8 文件。若某目录未能被自动发现，可用「扫描目录」补充本地路径。
- 本地索引格式可能随 Codex 更新改变。确认共享路径后再编辑。保存会修改原文件，其他使用同一目录的对话后续也可能看到修改。规则历史将包含在手动推送的私有仓库中。
- 在 Windows 上安装 PyYAML 后，运行 `python -m unittest test_rules` 测试目录发现、优先级、版本和只读保护。测试会在临时目录中构造文件，不会修改真实的规则。

## 功能与边界

- **清单和编辑**　扫描 `~/.agents/skills`、`~/.codex/skills` 和 `~/.codex/AGENTS.md`。通过 Codex CLI 读取可发现的插件。个人主文档可编辑，保存会直接修改原文件。系统和插件正文只读。
- **备注与版本**　手写备注和分类独立保存。首次扫描创建本地 Git 历史，可查看差异和载入旧版。程序只记录扫描时看见的版本，无法恢复两次扫描之间的中间状态。脚本、图片、参考资料等配套文件不在历史范围内。
- **Codex 概括**　默认关闭。可单篇生成，或为之后新增、修改的个人技能和可编辑的持久规则开启自动概括。依赖支持非交互模式的 `codex.exe` 和 ChatGPT 登录。操作会把文档及差异片段发送给 OpenAI，消耗 Codex 用量。长文会截断，生成的说明可能不准确。
- **GitHub 同步**　默认不推送。可通过 Git Credential Manager 手动推送至自己的私有仓库，使用独立的 `codex-shelf` 分支。请先检查所有历史版本，可能包含敏感信息。这是单向推送，未实现远端拉取或自动合并。

请勿公开「书架数据」。该目录包含本地版本库、备注、使用设置和运行信息。请将它与程序源码仓库分开保存。

## 从源码构建

在 Windows x64、Python 3.11、Node.js 24 和 Git for Windows 下验证过。在项目根目录打开 PowerShell，执行 `.\build.ps1`。脚本按锁文件安装前端依赖并创建 Python 虚拟环境，生成 `dist/SkillShelf.exe`。

前端使用 React、Lucide、@uiw/react-md-editor 和 rehype-sanitize，后端使用 Python、PyYAML、Git 和 Codex CLI。依赖许可见 [第三方声明](THIRD_PARTY_NOTICES.txt)。
